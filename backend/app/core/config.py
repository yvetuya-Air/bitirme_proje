
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


BACKEND_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):

    # Configuration générale
    app_name: str = "Behaviorguard"
    environment: str = "development"

    # Base de données
    database_url: str = "sqlite:///./behaviorguard.db"

    # Origines autorisées pour le frontend React
    cors_origins: str = (
        "http://localhost:5173,"
        "http://127.0.0.1:5173,"
        "http://localhost:5174,"
        "http://127.0.0.1:5174"
    )

    # Journaux techniques
    log_level: str = "INFO"

    pilot_contact: str = ""
    pilot_retention: str = ""
    pilot_data_access: str = ""
    pilot_backups_exports: str = ""
    pilot_institutional_reference: str = ""
    pilot_institutionally_validated: bool = False

    # Authentification JWT
    jwt_secret: str | None = None
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = 30

    # Chargement des variables d'environnement
    model_config = SettingsConfigDict(
        env_file=(BACKEND_DIR / ".env.local", BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

    @property
    def allowed_origins(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.cors_origins.split(",")
            if origin.strip()
        ]


@lru_cache
def get_settings() -> Settings:
    return Settings()
