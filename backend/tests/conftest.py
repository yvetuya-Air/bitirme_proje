import atexit
import os
from pathlib import Path
from tempfile import TemporaryDirectory

# Set isolation before test modules import the application's cached settings.
test_directory = TemporaryDirectory(prefix="behaviorguard_test_")
db_path = Path(test_directory.name) / "test.db"
os.environ["DATABASE_URL"] = f"sqlite:///{db_path.as_posix()}"
os.environ["JWT_SECRET"] = "test-only-token-secret-" + "x" * 48
os.environ["CORS_ORIGINS"] = "http://localhost:5173,http://127.0.0.1:5173"


@atexit.register
def close_test_database():
    from app.database.connection import engine
    engine.dispose()
    test_directory.cleanup()
