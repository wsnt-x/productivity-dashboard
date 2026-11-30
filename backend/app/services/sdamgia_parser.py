"""Import sdamgia.ru tasks as screenshots of condition and solution blocks.

Uses synchronous Playwright (Windows-friendly: no asyncio subprocesses).
The FastAPI endpoint runs this function in a thread pool.

Supports links to a full test (``/test?id=...``) and to a single problem
(``/problem?id=...``).
"""

from __future__ import annotations

import logging
import re
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import (
    BrowserContext,
    Error as PlaywrightError,
    Locator,
    Page,
    sync_playwright,
)

logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)
if not logger.handlers:
    _handler = logging.StreamHandler()
    _handler.setFormatter(
        logging.Formatter("%(asctime)s [%(levelname)s] %(name)s: %(message)s")
    )
    logger.addHandler(_handler)
    logger.propagate = False

BACKEND_DIR = Path(__file__).resolve().parents[2]
TASKS_DIR = BACKEND_DIR / "static" / "tasks"

MAX_TASKS = 10
TASK_BLOCK_SELECTOR = ".prob_maindiv"
CONDITION_SELECTORS = (".pbody", ".prob_maindiv")
SOLUTION_SELECTORS = (".solution", "[id^='sol']", ".sol")

NAV_TIMEOUT_MS = 90_000
SELECTOR_TIMEOUT_MS = 45_000
SCREENSHOT_WIDTH = 900
SCREENSHOT_ZOOM = 1.5

USER_AGENT = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/126.0.0.0 Safari/537.36"
)

_TEST_PATH_RE = re.compile(r"/(?:test|variant)/(\d+)")


class SdamgiaImportError(Exception):
    """Raised when tasks cannot be imported from sdamgia.ru."""


def _extract_id(url: str) -> str:
    parsed = urlparse(url.strip())
    task_id = parse_qs(parsed.query).get("id", [""])[0].strip()

    if not task_id:
        match = _TEST_PATH_RE.search(parsed.path)
        if match:
            task_id = match.group(1)

    if not task_id.isdigit():
        raise ValueError(
            "Не удалось найти ID в ссылке. Поддерживаются ссылки вида "
            "https://math-ege.sdamgia.ru/test?id=12345678 или "
            "https://math-ege.sdamgia.ru/problem?id=694561"
        )
    return task_id


def _detect_link_type(url: str) -> str:
    path = urlparse(url.strip()).path.rstrip("/").lower()
    if path.endswith("/problem") or "/problem/" in path:
        return "problem"
    if path.endswith("/test") or "/test/" in path:
        return "test"
    raise ValueError(
        "Ссылка должна вести на тест (/test?id=...) или на задание (/problem?id=...)"
    )


def _validate_url(url: str) -> str:
    host = (urlparse(url.strip()).hostname or "").lower()
    if not host.endswith("sdamgia.ru"):
        raise ValueError("Ссылка должна вести на сайт sdamgia.ru")
    return url.strip()


def _safe_name(value: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "_", value).strip("_")
    return cleaned or "task"


def _read_task_id(block: Locator, index: int, variant_id: str) -> str:
    try:
        href = block.locator("a[href*='problem?id=']").first.get_attribute("href")
        if href:
            problem_id = parse_qs(urlparse(href).query).get("id", [""])[0]
            if problem_id.isdigit():
                return problem_id
    except PlaywrightError:
        logger.warning("Не удалось прочитать ссылку задачи, беру id блока", exc_info=True)

    for attribute in ("data-id", "id"):
        raw = block.get_attribute(attribute)
        digits = re.sub(r"\D", "", raw or "")
        if digits:
            return digits

    return f"{variant_id}_{index + 1}"


def _solution_url(test_url: str, task_id: str) -> str | None:
    if not task_id.isdigit():
        return None

    parsed = urlparse(test_url)
    return f"{parsed.scheme}://{parsed.netloc}/problem?id={task_id}"


def _first_existing(container: Locator, selectors: tuple[str, ...]) -> Locator | None:
    for selector in selectors:
        locator = container.locator(selector).first
        if locator.count() > 0:
            return locator
    return None


def _reveal(locator: Locator) -> None:
    if locator.is_visible():
        return

    try:
        locator.evaluate(
            """(element) => {
                element.removeAttribute('hidden');
                element.style.display = 'block';
                element.style.visibility = 'visible';
                element.style.opacity = '1';
            }"""
        )
    except PlaywrightError:
        logger.warning("Не удалось принудительно показать блок решения", exc_info=True)


def _hide_overlays(page: Page) -> None:
    """Скрыть поверх страницы фиксированные баннеры/меню.

    На «Решу ЕГЭ» слева снизу висит фиксированный блок, который при
    full-page скриншоте попадает поверх условия и закрывает начало строк.
    """
    try:
        hidden = page.evaluate(
            """() => {
                let count = 0;
                document.querySelectorAll('*').forEach((node) => {
                    const style = getComputedStyle(node);
                    if (style.position !== 'fixed' && style.position !== 'sticky') {
                        return;
                    }
                    if (style.visibility === 'hidden') {
                        return;
                    }
                    node.style.setProperty('visibility', 'hidden', 'important');
                    count += 1;
                });
                return count;
            }"""
        )
        logger.info("Скрыто фиксированных элементов поверх страницы: %s", hidden)
    except PlaywrightError:
        logger.warning("Не удалось скрыть фиксированные элементы", exc_info=True)


def _prepare_for_screenshot(locator: Locator) -> None:
    """Задать контейнеру фиксированную ширину и увеличить масштаб контента.

    CSS ``zoom`` масштабирует сам блок, поэтому ширина макета делится на
    коэффициент увеличения: итоговый скриншот остаётся 900px, но текст и
    картинки внутри выглядят в 1.5 раза крупнее.
    """
    logger.info(
        "Готовлю контейнер: ширина=%dpx, zoom=%s",
        SCREENSHOT_WIDTH,
        SCREENSHOT_ZOOM,
    )
    try:
        metrics = locator.evaluate(
            """(element, params) => {
                const { width, zoom } = params;
                const widthPx = width + 'px';
                const layoutWidthPx = (width / zoom) + 'px';

                const forceVisible = (node) => {
                    node.style.setProperty('overflow', 'visible', 'important');
                    node.style.setProperty('box-sizing', 'border-box', 'important');
                };

                // Родители не масштабируем, чтобы zoom не перемножался.
                // Им достаточно фиксированной ширины и видимого overflow.
                let parent = element.parentElement;
                let depth = 0;
                while (parent && depth < 8) {
                    parent.style.setProperty('width', widthPx, 'important');
                    parent.style.setProperty('max-width', widthPx, 'important');
                    parent.style.setProperty('min-width', '0', 'important');
                    forceVisible(parent);
                    parent = parent.parentElement;
                    depth += 1;
                }

                element.style.setProperty('zoom', String(zoom), 'important');
                element.style.setProperty('width', layoutWidthPx, 'important');
                element.style.setProperty('max-width', layoutWidthPx, 'important');
                element.style.setProperty('min-width', '0', 'important');
                forceVisible(element);

                // Картинки не должны вылезать за пределы блока.
                element.querySelectorAll('img, svg').forEach((node) => {
                    node.style.setProperty('max-width', '100%', 'important');
                    node.style.setProperty('height', 'auto', 'important');
                    node.style.setProperty('overflow', 'visible', 'important');
                });
                element.querySelectorAll('table, pre, code').forEach((node) => {
                    node.style.setProperty('max-width', '100%', 'important');
                    node.style.setProperty('overflow', 'visible', 'important');
                });
                element.querySelectorAll('table').forEach((table) => {
                    table.style.setProperty('width', 'auto', 'important');
                });

                // flow-root включает в высоту плавающие картинки (float: right).
                element.style.setProperty('display', 'flow-root', 'important');
                element.style.setProperty('height', 'auto', 'important');
                element.style.setProperty('min-height', '0', 'important');
                void element.offsetWidth;

                // getBoundingClientRect уже учитывает zoom, поэтому эти
                // координаты можно напрямую использовать для clip.
                const rect = element.getBoundingClientRect();
                return {
                    width: Math.ceil(rect.width),
                    height: Math.ceil(rect.height),
                    zoom: getComputedStyle(element).zoom,
                };
            }""",
            {"width": SCREENSHOT_WIDTH, "zoom": SCREENSHOT_ZOOM},
        )
        logger.info(
            "Размер контейнера для скриншота: %sx%s (zoom=%s)",
            metrics.get("width"),
            metrics.get("height"),
            metrics.get("zoom"),
        )
        locator.page.wait_for_timeout(300)
    except PlaywrightError:
        logger.warning("Не удалось подготовить контейнер к скриншоту", exc_info=True)


def _save_screenshot(locator: Locator, path: Path) -> bool:
    logger.info("Делаю скриншот: %s", path.name)
    try:
        page = locator.page
        locator.scroll_into_view_if_needed(timeout=10_000)

        # Даём странице догрузить картинки (графики, геометрию) и шрифты.
        try:
            locator.evaluate(
                """(element) => Promise.all(
                    Array.from(element.querySelectorAll('img')).map((img) => {
                        if (img.complete && img.naturalWidth > 0) {
                            return Promise.resolve();
                        }
                        return new Promise((resolve) => {
                            const done = () => resolve();
                            img.addEventListener('load', done, { once: true });
                            img.addEventListener('error', done, { once: true });
                            setTimeout(done, 5000);
                        });
                    }),
                )"""
            )
        except PlaywrightError:
            logger.warning("Не все изображения загрузились перед скриншотом")
        page.wait_for_timeout(1_000)

        # Убираем фиксированные баннеры, которые перекрывают текст на скриншоте.
        _hide_overlays(page)

        # Раскрываем контейнер, иначе элемент снимется обрезанным по ширине.
        _prepare_for_screenshot(locator)

        # Снимаем область по абсолютным координатам страницы. Это важно:
        # после расширения блока страница может получить горизонтальный скролл,
        # и обычный locator.screenshot() обрежет левый край.
        clip = locator.evaluate(
            """(element) => {
                const rect = element.getBoundingClientRect();
                return {
                    x: Math.max(0, Math.floor(rect.left + window.scrollX)),
                    y: Math.max(0, Math.floor(rect.top + window.scrollY)),
                    width: Math.ceil(rect.width),
                    height: Math.ceil(rect.height),
                };
            }"""
        )
        logger.info("Область скриншота: %s", clip)

        page.screenshot(
            path=str(path),
            type="png",
            full_page=True,
            clip=clip,
            animations="disabled",
        )
        exists = path.exists() and path.stat().st_size > 0
        if exists:
            logger.info("Скриншот сохранён: %s (%d байт)", path.name, path.stat().st_size)
        else:
            logger.warning("Скриншот пустой: %s", path.name)
        return exists
    except PlaywrightError:
        logger.warning("Не удалось сделать скриншот %s", path.name, exc_info=True)
        return False


def _goto_with_retry(page: Page, url: str, attempts: int = 2) -> None:
    last_error: Exception | None = None

    for attempt in range(1, attempts + 1):
        try:
            logger.info("Перехожу по ссылке (попытка %d/%d): %s", attempt, attempts, url)
            page.goto(url, wait_until="domcontentloaded", timeout=NAV_TIMEOUT_MS)
            logger.info("Страница загружена: %s", page.url)
            return
        except PlaywrightError as exc:
            last_error = exc
            logger.warning("Не удалось открыть страницу (попытка %d): %s", attempt, exc)
            if attempt < attempts:
                page.wait_for_timeout(1_500)

    raise SdamgiaImportError(
        "Не удалось загрузить страницу. Возможно, сайт блокирует бота "
        "или превышено время ожидания."
    ) from last_error


def _wait_for_any(page: Page, selector: str, timeout: int) -> bool:
    try:
        page.wait_for_selector(selector, timeout=timeout)
        return True
    except PlaywrightError:
        return False


def _screenshot_solution(page: Page, task_id: str, path: Path) -> bool:
    _wait_for_any(page, f"#sol{task_id}, .solution", timeout=15_000)

    locator = page.locator(f"#sol{task_id}").first
    if locator.count() == 0:
        locator = page.locator(".solution").first
    if locator.count() == 0:
        logger.info("Блок решения для задачи %s не найден", task_id)
        return False

    _reveal(locator)
    return _save_screenshot(locator, path)


def _import_single_problem(
    context: BrowserContext,
    url: str,
    task_id: str,
) -> list[dict]:
    logger.info("Импорт одного задания: id=%s", task_id)
    page = context.new_page()

    try:
        _goto_with_retry(page, url)

        try:
            page.wait_for_load_state("networkidle", timeout=5_000)
        except PlaywrightError:
            logger.info("networkidle не дождались на странице задания, продолжаю")
        page.wait_for_timeout(1_000)

        logger.info("Жду блок условия (.pbody/.prob_maindiv)")
        found = _wait_for_any(
            page, ".pbody, .prob_maindiv", timeout=SELECTOR_TIMEOUT_MS
        )
        if not found:
            raise SdamgiaImportError(
                "Не удалось найти блок условия задания (.pbody). "
                "Возможно, сайт блокирует бота или изменил разметку."
            )

        condition = _first_existing(page.locator("body"), CONDITION_SELECTORS)
        if condition is None:
            raise SdamgiaImportError("Блок условия задания не найден на странице.")

        safe_id = _safe_name(task_id)
        condition_path = TASKS_DIR / f"task_{safe_id}.png"

        if not _save_screenshot(condition, condition_path):
            raise SdamgiaImportError(
                "Не удалось сделать скриншот условия задания. "
                "Возможно, сайт блокирует бота или превышено время ожидания."
            )

        solution_path: Path | None = None
        candidate = TASKS_DIR / f"solution_{safe_id}.png"
        if _screenshot_solution(page, task_id, candidate):
            solution_path = candidate

        return [
            {
                "task_id": task_id,
                "condition_image_url": f"/static/tasks/{condition_path.name}",
                "solution_image_url": (
                    f"/static/tasks/{solution_path.name}"
                    if solution_path is not None
                    else None
                ),
            }
        ]
    except SdamgiaImportError:
        raise
    except PlaywrightError as exc:
        logger.exception("Playwright error while importing single problem")
        raise SdamgiaImportError(
            "Не удалось загрузить страницу задания. Возможно, сайт блокирует бота "
            "или превышено время ожидания."
        ) from exc
    finally:
        page.close()


def _import_test(
    context: BrowserContext,
    url: str,
    variant_id: str,
) -> list[dict]:
    logger.info("Импорт теста: id=%s", variant_id)
    page = context.new_page()
    solution_page = context.new_page()
    results: list[dict] = []

    try:
        _goto_with_retry(page, url)

        logger.info("Жду блоки задач (.prob_maindiv)")
        found = _wait_for_any(
            page, TASK_BLOCK_SELECTOR, timeout=SELECTOR_TIMEOUT_MS
        )
        if not found:
            raise SdamgiaImportError(
                "На странице не найдены блоки задач (.prob_maindiv). "
                "Возможно, сайт блокирует бота или изменил разметку."
            )

        try:
            page.wait_for_load_state("networkidle", timeout=5_000)
            logger.info("networkidle дождались")
        except PlaywrightError:
            logger.info("networkidle не дождались, продолжаю работу")
        page.wait_for_timeout(1_000)

        blocks = page.locator(TASK_BLOCK_SELECTOR)
        total = min(blocks.count(), MAX_TASKS)
        logger.info("Найдено задач: %d", total)
        if total == 0:
            raise SdamgiaImportError("В тесте не найдено задач.")

        for index in range(total):
            logger.info("Обрабатываю задачу %d/%d", index + 1, total)
            block = blocks.nth(index)

            condition = _first_existing(block, CONDITION_SELECTORS)
            if condition is None:
                logger.warning("У задачи %d нет блока условия, пропускаю", index + 1)
                continue

            task_id = _read_task_id(block, index, variant_id)
            safe_id = _safe_name(task_id)

            condition_path = TASKS_DIR / f"task_{safe_id}.png"
            if not _save_screenshot(condition, condition_path):
                logger.warning("Скриншот условия задачи %s не удался, пропускаю", task_id)
                continue

            solution_path: Path | None = None
            solution = _first_existing(block, SOLUTION_SELECTORS)
            if solution is not None:
                _reveal(solution)
                candidate = TASKS_DIR / f"solution_{safe_id}.png"
                if _save_screenshot(solution, candidate):
                    solution_path = candidate

            if solution_path is None:
                problem_url = _solution_url(url, task_id)
                if problem_url is not None:
                    try:
                        _goto_with_retry(solution_page, problem_url, attempts=1)
                        candidate = TASKS_DIR / f"solution_{safe_id}.png"
                        if _screenshot_solution(solution_page, task_id, candidate):
                            solution_path = candidate
                    except (PlaywrightError, SdamgiaImportError):
                        logger.warning(
                            "Не удалось получить решение задачи %s", task_id, exc_info=True
                        )

            results.append(
                {
                    "task_id": task_id,
                    "condition_image_url": f"/static/tasks/{condition_path.name}",
                    "solution_image_url": (
                        f"/static/tasks/{solution_path.name}"
                        if solution_path is not None
                        else None
                    ),
                }
            )
    except SdamgiaImportError:
        raise
    except PlaywrightError as exc:
        logger.exception("Playwright error while importing test")
        raise SdamgiaImportError(
            "Не удалось загрузить страницу теста. Возможно, сайт блокирует бота "
            "или превышено время ожидания."
        ) from exc
    finally:
        solution_page.close()
        page.close()

    if not results:
        raise SdamgiaImportError("Не удалось сделать скриншоты ни одной задачи.")

    return results


def parse_tasks_from_url(url: str) -> list[dict]:
    """Screenshot condition/solution for a sdamgia test or a single problem.

    Synchronous on purpose: async Playwright cannot spawn subprocesses on the
    Windows Uvicorn event loop. Call it via ``run_in_threadpool``.
    """
    logger.info("Начало импорта задач: url=%s", url)

    if not url or not url.strip():
        raise ValueError("Ссылка не может быть пустой")

    validated_url = _validate_url(url)
    link_type = _detect_link_type(validated_url)
    task_id = _extract_id(validated_url)
    logger.info("Тип ссылки: %s, id=%s", link_type, task_id)

    TASKS_DIR.mkdir(parents=True, exist_ok=True)

    try:
        logger.info("Открываю браузер Playwright")
        with sync_playwright() as playwright:
            browser = playwright.chromium.launch(
                headless=True,
                args=[
                    "--disable-blink-features=AutomationControlled",
                    "--disable-dev-shm-usage",
                ],
            )
            logger.info("Браузер открыт")

            context = browser.new_context(
                viewport={"width": 1920, "height": 1080},
                device_scale_factor=2,
                locale="ru-RU",
                user_agent=USER_AGENT,
            )
            context.add_init_script(
                "Object.defineProperty(navigator, 'webdriver', { get: () => undefined })"
            )

            try:
                if link_type == "problem":
                    return _import_single_problem(context, validated_url, task_id)
                return _import_test(context, validated_url, task_id)
            finally:
                logger.info("Закрываю браузер")
                context.close()
                browser.close()
    except (ValueError, SdamgiaImportError):
        raise
    except PlaywrightError as exc:
        logger.exception("Playwright error at browser level")
        raise SdamgiaImportError(
            "Не удалось загрузить страницу. Возможно, сайт блокирует бота "
            "или превышено время ожидания."
        ) from exc
    except Exception as exc:
        logger.exception("Unexpected import error")
        raise SdamgiaImportError(f"Не удалось импортировать задачи: {exc}") from exc
