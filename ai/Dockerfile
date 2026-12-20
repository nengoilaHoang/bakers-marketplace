FROM python:3.13-slim as builder

ENV PYTHONDONTWRITEBYTECODE=1 \ 
		PYTHONFAULTHANDLER=1 \
    PIP_NO_CACHE_DIR=off \
    PIP_DISABLE_PIP_VERSION_CHECK=on \
    PIP_DEFAULT_TIMEOUT=100

ENV POETRY_NO_INTERACTION=1 \
    POETRY_VIRTUALENVS_IN_PROJECT=true

RUN pip install poetry

WORKDIR /app
COPY ai/pyproject.toml ai/poetry.lock ./
RUN poetry install --only main --no-root

COPY ai/README.md ./
COPY ai/src ./src
RUN poetry install --only main

FROM python:3.13-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/app/.venv/bin:$PATH"

RUN useradd --create-home appuser
WORKDIR /app

COPY --from=builder /app/.venv /app/.venv
COPY --from=builder /app/src /app/src

USER appuser

CMD ["uvicorn", "ai.main:app", "--host", "0.0.0.0", "--port", "8000"]



