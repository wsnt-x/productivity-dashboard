# Правила работы с Git

1. Никогда не использовать fast-forward слияние.
2. Всегда использовать флаг `--no-ff` при слиянии веток в main: `git merge --no-ff feature/branch-name`.
3. Это необходимо, чтобы на GitHub создавался Merge Commit и кнопка Revert всегда была доступна.
