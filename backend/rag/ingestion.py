"""
KrishiSathi AI — PDF Ingestion Pipeline

Orchestrates: PDF loading → text cleaning → chunking → JSONL storage.

save_chunks and load_chunks are pure-Python and do not require pymupdf.
process_pdf lazily imports the PDF loader only when actually called.
"""

import json
from pathlib import Path


def process_pdf(file_path: str | Path) -> list[dict]:
    """
    Load, clean and chunk a PDF document.

    Requires pymupdf (imported lazily so the rest of the module
    works without it in test environments).
    """
    # Lazy import — only needed when actually processing PDFs.
    from backend.rag.loaders import load_pdf
    from backend.rag.cleaner import clean_text
    from backend.rag.chunker import create_chunks

    pages = load_pdf(file_path)

    for page in pages:
        page["content"] = clean_text(page["content"])

    chunks = create_chunks(pages)
    return chunks


def save_chunks(
    chunks: list[dict],
    output_path: str | Path,
) -> None:
    """Save chunks as JSON Lines (JSONL)."""

    output_path = Path(output_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)

    with output_path.open("w", encoding="utf-8") as file:
        for chunk in chunks:
            file.write(json.dumps(chunk, ensure_ascii=False) + "\n")


def load_chunks(input_path: str | Path) -> list[dict]:
    """Load processed chunks from a JSONL file."""

    input_path = Path(input_path)

    if not input_path.exists():
        raise FileNotFoundError(f"Chunk file not found: {input_path}")

    chunks = []

    with input_path.open("r", encoding="utf-8") as file:
        for line_number, line in enumerate(file, start=1):
            if not line.strip():
                continue
            try:
                chunks.append(json.loads(line))
            except json.JSONDecodeError as error:
                raise ValueError(
                    f"Invalid JSON on line {line_number}"
                ) from error

    return chunks
