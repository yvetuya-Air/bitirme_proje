from collections.abc import Generator
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from pathlib import Path
from sqlalchemy.orm import Session, sessionmaker
from app.core.config import BACKEND_DIR, get_settings

DATABASE_URL = make_url(get_settings().database_url)
if DATABASE_URL.get_backend_name() == "sqlite" and DATABASE_URL.database not in (None, "", ":memory:") and DATABASE_URL.query.get("uri") != "true":
    database_file = Path(DATABASE_URL.database)
    if not database_file.is_absolute():
        DATABASE_URL = DATABASE_URL.set(database=str(BACKEND_DIR / database_file))
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if DATABASE_URL.get_backend_name() == "sqlite" else {},
    pool_pre_ping=True,
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def get_db() -> Generator[Session, None, None]:
    with SessionLocal() as session:
        yield session


def database_is_available() -> bool:
    with engine.connect() as connection:
        connection.execute(text("SELECT 1"))
    return True
