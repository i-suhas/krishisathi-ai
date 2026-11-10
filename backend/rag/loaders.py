
from pathlib import Path
import hashlib
import pymupdf


def generate_document_id(file_path: Path) -> str:
    """Generate a unique SHA-256 ID for a document."""

    sha256 = hashlib.sha256()

    with file_path.open("rb") as file:
        for block in iter(lambda: file.read(1024 * 1024), b""):
            sha256.update(block)

    return sha256.hexdigest()


def load_pdf(file_path: str | Path) -> list[dict]:
    """Extract text and metadata from every page of a PDF."""

    file_path = Path(file_path)

    if not file_path.exists():
        raise FileNotFoundError(f"PDF not found: {file_path}")

    if file_path.suffix.lower() != ".pdf":
        raise ValueError("Only PDF files are supported.")

    document_id = generate_document_id(file_path)
    extracted_pages = []

    with pymupdf.open(file_path) as pdf:
        pdf_metadata = pdf.metadata or {}
        title = pdf_metadata.get("title") or file_path.stem
        total_pages = len(pdf)

        for page_number, page in enumerate(pdf, start=1):
            text = page.get_text("text", sort=True)

            extracted_pages.append({
                "document_id": document_id,
                "source": file_path.name,
                "title": title,
                "page": page_number,
                "total_pages": total_pages,
                "content": text,
                "language": file_path.parent.name,
                "file_type": "pdf"
            })

    if not any(page["content"].strip() for page in extracted_pages):
        raise ValueError(
            "No extractable text found. "
            "This may be a scanned PDF requiring OCR."
        )

    return extracted_pages
