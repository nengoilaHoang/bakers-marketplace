from typing import Literal

from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    google_api_key: str | None = None
    google_chat_model: str = "gemini-3.5-flash-lite"
    google_plan_model: str | None = None
    google_embed_model: str = "gemini-embedding-001"

    embed_provider: Literal["ollama", "gemini"] = "ollama"
    embed_dimensions: int = 768

    ollama_base_url: str = "http://host.docker.internal:11434"
    ollama_embed_model: str = "nomic-embed-text"  # 768 dims

    db_host: str = "postgres"
    db_port: int = 5432
    db_name: str = "bakers_marketplace"
    db_user: str = "postgres"
    db_pass: str = "postgres"

    backend_url: str = "http://backend:4000/api"
    ai_service_secret: str | None = None

    class Config:
        env_file = ".env.development"


settings = Settings()
