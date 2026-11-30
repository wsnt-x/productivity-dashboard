import logging
import os
from collections.abc import AsyncIterator

from google import genai
from google.genai import types

logger = logging.getLogger(__name__)

DEFAULT_MODEL = "gemini-1.5-flash"


class GeminiServiceError(Exception):
    """Raised when the Gemini API call fails."""


class GeminiService:
    """Async wrapper around the official google-genai SDK."""

    def __init__(self) -> None:
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            raise GeminiServiceError("GEMINI_API_KEY is not set in environment")

        self.model = os.getenv("GEMINI_MODEL", DEFAULT_MODEL)
        self._client = genai.Client(api_key=api_key)

    async def generate_stream(self, prompt: str) -> AsyncIterator[str]:
        """Stream the model response chunk by chunk."""
        try:
            stream = await self._client.aio.models.generate_content_stream(
                model=self.model,
                contents=prompt,
                config=types.GenerateContentConfig(temperature=0.7),
            )
            async for chunk in stream:
                text = chunk.text
                if text:
                    yield text
        except Exception as exc:
            logger.exception("Gemini streaming request failed")
            raise GeminiServiceError(
                f"Gemini streaming request failed: {exc}"
            ) from exc

    async def analyze_text(self, text: str, question: str) -> str:
        """Send a single non-streaming request and return the response text."""
        prompt = (
            "Ниже приведен текст. Ответь на вопрос пользователя, опираясь на него.\n\n"
            f"Текст:\n{text}\n\n"
            f"Вопрос:\n{question}"
        )
        try:
            response = await self._client.aio.models.generate_content(
                model=self.model,
                contents=prompt,
                config=types.GenerateContentConfig(temperature=0.3),
            )
            return response.text or ""
        except Exception as exc:
            logger.exception("Gemini analyze request failed")
            raise GeminiServiceError(
                f"Gemini analyze request failed: {exc}"
            ) from exc
