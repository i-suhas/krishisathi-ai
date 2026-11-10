"""
KrishiSathi AI — Application Configuration

All runtime settings are loaded from environment variables with
sensible defaults. Import the `settings` singleton from this module.
"""

import os
from dataclasses import dataclass, field
from pathlib import Path

from dotenv import load_dotenv

ROOT_DIR = Path(__file__).resolve().parents[1]
load_dotenv(ROOT_DIR / ".env")


@dataclass(frozen=True)
class Settings:
    # ── Application identity ──────────────────────────────────────────────
    app_name: str = "KrishiSathi AI"
    app_version: str = "1.0.0"
    environment: str = os.getenv("APP_ENV", "local")

    # ── Ollama LLM ────────────────────────────────────────────────────────
    ollama_base_url: str = os.getenv(
        "OLLAMA_BASE_URL", "http://localhost:11434"
    )
    ollama_model: str = os.getenv("OLLAMA_MODEL", "qwen3:1.7b")
    ollama_timeout: int = int(os.getenv("OLLAMA_TIMEOUT", "180"))

    # ── Embedding model ───────────────────────────────────────────────────
    embedding_model: str = os.getenv(
        "EMBEDDING_MODEL", "intfloat/multilingual-e5-small"
    )
    embedding_device: str = os.getenv("EMBEDDING_DEVICE", "cpu")

    # ── Paths ─────────────────────────────────────────────────────────────
    # Computed as properties so they remain Path objects even though
    # the dataclass is frozen.  All callers should use these attributes.
    @property
    def root_dir(self) -> Path:
        return ROOT_DIR

    @property
    def data_dir(self) -> Path:
        return ROOT_DIR / "data"

    @property
    def knowledge_base_dir(self) -> Path:
        return ROOT_DIR / "data" / "knowledge_base"

    @property
    def processed_dir(self) -> Path:
        return ROOT_DIR / "data" / "processed"

    @property
    def vector_db_dir(self) -> Path:
        path_env = os.getenv("VECTOR_DB_PATH", "")
        if path_env:
            return Path(path_env)
        return ROOT_DIR / "data" / "vector_db"

    @property
    def market_data_dir(self) -> Path:
        return ROOT_DIR / "data" / "market"

    @property
    def chunks_path(self) -> Path:
        return self.processed_dir / "chunks.jsonl"

    # ── ChromaDB ──────────────────────────────────────────────────────────
    collection_name: str = "krishisathi_agri_knowledge"

    # ── Retrieval ─────────────────────────────────────────────────────────
    retrieval_top_k: int = int(os.getenv("RETRIEVAL_TOP_K", "5"))
    # Minimum similarity score to include a result (0.0 = no filter)
    retrieval_min_similarity: float = float(
        os.getenv("RETRIEVAL_MIN_SIMILARITY", "0.5")
    )

    # ── Translation ───────────────────────────────────────────────────────
    # Set TRANSLATION_ENABLED=false to disable translation completely.
    translation_enabled: bool = (
        os.getenv("TRANSLATION_ENABLED", "true").lower() == "true"
    )
    translation_model: str = os.getenv(
        "TRANSLATION_MODEL",
        "ai4bharat/indictrans2-en-indic-dist-200M",
    )
    translation_device: str = os.getenv("TRANSLATION_DEVICE", "cpu")
    # HF token — loaded from env only, never hardcoded here.
    huggingface_token: str = os.getenv("HUGGINGFACE_TOKEN", "")

    # ── Safety ────────────────────────────────────────────────────────────
    safety_enabled: bool = (
        os.getenv("SAFETY_ENABLED", "true").lower() == "true"
    )

    # ── Market data ───────────────────────────────────────────────────────
    market_demo_csv: str = "demo_prices.csv"

    # ── Logging ───────────────────────────────────────────────────────────
    log_level: str = os.getenv("LOG_LEVEL", "INFO")


# Module-level singleton — import this everywhere.
settings = Settings()
