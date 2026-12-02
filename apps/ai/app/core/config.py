from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=Path(__file__).resolve().parents[2] / '.env', extra='ignore')
    ai_service_api_key: str = ''
    ai_provider: str = 'local'
    gemini_api_key: str = ''
    gemini_model: str = ''
    gemini_fallback_models: str = 'gemini-flash-lite-latest,gemini-flash-latest'
    redis_url: str = 'redis://localhost:6379/0'
    celery_result_backend: str = 'redis://localhost:6379/1'
    web_api_url: str = 'http://127.0.0.1:3000'
    ingestion_api_key: str = ''
    ms_graph_tenant_id: str = ''
    ms_graph_client_id: str = ''
    ms_graph_client_secret: str = ''
    ms_graph_mailbox: str = ''
    mail_poll_enabled: bool = False
    mail_poll_seconds: int = 120

@lru_cache
def settings() -> Settings:
    return Settings()
