"""Document ingestion and storage for the browser's private source library."""

from collections.abc import Iterator
from contextlib import closing, contextmanager
from datetime import UTC, datetime
from hashlib import sha256
from io import BytesIO
import os
from pathlib import Path
import re
import sqlite3
import unicodedata
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException, Request, Response
from pypdf import PdfReader
from pypdf.errors import PdfReadError
from starlette.concurrency import run_in_threadpool
from starlette.datastructures import UploadFile
from starlette.exceptions import HTTPException as StarletteHTTPException
from starlette.formparsers import MultiPartException

from .engine import LANGUAGE_PATTERN, Source


MAX_FILE_BYTES = 5 * 1024 * 1024
MAX_REQUEST_BYTES = MAX_FILE_BYTES + 64 * 1024
MAX_PDF_PAGES = 30
MAX_PDF_PAGE_STREAM_BYTES = 4 * 1024 * 1024
MAX_TEXT_CHARS = 100_000
MAX_DOCUMENTS = 10
MAX_TITLE_CHARS = 120
CHUNK_CHARS = 1100
MEDIA_TYPES = {".pdf": "application/pdf", ".txt": "text/plain", ".md": "text/markdown"}
BREAKS = re.compile(r"(?<=[.!?।])\s+|\n\s*\n")
UPLOAD_HEADER = "X-Atlas-Library"
UPLOAD_LINK = "/#library"
PRIVATE_HEADERS = {"Cache-Control": "no-store"}

SCHEMA = """
CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    owner_hash TEXT NOT NULL,
    digest TEXT NOT NULL,
    title TEXT NOT NULL,
    filename TEXT NOT NULL,
    language TEXT NOT NULL,
    media_type TEXT NOT NULL,
    uploaded_at TEXT NOT NULL,
    page_count INTEGER,
    chunk_count INTEGER NOT NULL,
    bytes INTEGER NOT NULL,
    UNIQUE (owner_hash, digest)
);
CREATE INDEX IF NOT EXISTS documents_owner_date ON documents (owner_hash, uploaded_at DESC);
CREATE TABLE IF NOT EXISTS chunks (
    document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    ordinal INTEGER NOT NULL,
    page INTEGER,
    language TEXT NOT NULL,
    text TEXT NOT NULL,
    PRIMARY KEY (document_id, ordinal)
);
"""
DOCUMENT_FIELDS = "id, title, filename, language, media_type, uploaded_at, page_count, chunk_count, bytes"


class UploadError(Exception):
    def __init__(self, status: int, detail: str):
        super().__init__(detail)
        self.status = status


def library_owner(token: str | None) -> str | None:
    if not token or len(token) != 36:
        return None
    try:
        key = UUID(token)
    except ValueError:
        return None
    if key.version != 4 or str(key) != token.lower():
        return None
    return sha256(key.bytes).hexdigest()


def _required_owner(token: str | None) -> str:
    owner = library_owner(token)
    if owner is None:
        raise UploadError(401, "Open Source Library in your browser to start a private library.")
    return owner


def _label(value: str) -> str:
    return " ".join("".join(char for char in value if not unicodedata.category(char).startswith("C")).split())


def _language(text: str) -> str:
    kannada = len(LANGUAGE_PATTERN.findall(text))
    latin = sum(char.isascii() and char.isalpha() for char in text)
    return "kn" if kannada and kannada >= latin else "en"


def _pages(raw: bytes, suffix: str) -> tuple[list[tuple[int | None, str]], int | None]:
    if suffix != ".pdf":
        try:
            decoded = raw.decode("utf-8-sig")
        except UnicodeDecodeError as exc:
            raise UploadError(422, "Save the text document in UTF-8 and upload it again.") from exc
        if "\0" in decoded:
            raise UploadError(422, "This file contains binary content. Upload a UTF-8 text document.")
        return [(None, decoded)], None

    if not raw.startswith(b"%PDF-"):
        raise UploadError(422, "The file does not contain a valid PDF header.")
    pages = []
    extracted_chars = 0
    try:
        reader = PdfReader(BytesIO(raw), root_object_recovery_limit=100)
        if reader.is_encrypted:
            raise UploadError(422, "Unlock the PDF before uploading it.")
        count = len(reader.pages)
        if count > MAX_PDF_PAGES:
            raise UploadError(413, f"PDFs can contain up to {MAX_PDF_PAGES} pages.")
        for number, page in enumerate(reader.pages, start=1):
            contents = page.get_contents()
            if contents is None:
                continue
            if len(contents.get_data()) > MAX_PDF_PAGE_STREAM_BYTES:
                raise UploadError(413, "One PDF page is too large to extract. Try a simpler text PDF.")
            page_text = page.extract_text() or ""
            extracted_chars += len(page_text)
            if extracted_chars > MAX_TEXT_CHARS:
                raise UploadError(413, f"A file can contain up to {MAX_TEXT_CHARS:,} extracted characters.")
            pages.append((number, page_text))
    except (PdfReadError, KeyError, ValueError, TypeError, IndexError, RecursionError, OverflowError) as exc:
        raise UploadError(422, "The PDF could not be read. Try exporting it again as a text-selectable PDF.") from exc
    return pages, count


def _text_chunks(text: str) -> Iterator[str]:
    buffer = ""
    for segment in BREAKS.split(text):
        segment = " ".join(segment.split())
        if not segment:
            continue
        if buffer and len(buffer) + len(segment) + 1 > CHUNK_CHARS:
            yield buffer
            buffer = ""
        while len(segment) > CHUNK_CHARS:
            boundary = segment.rfind(" ", 0, CHUNK_CHARS + 1)
            if boundary < CHUNK_CHARS // 2:
                boundary = CHUNK_CHARS
            yield segment[:boundary]
            segment = segment[boundary:].lstrip()
        buffer = f"{buffer} {segment}" if buffer else segment
    if buffer:
        yield buffer


class UploadStore:
    def __init__(self, path: Path | str | None = None):
        self.path = Path(path or os.getenv("ATLAS_UPLOAD_DB", "data/atlas-uploads.sqlite3"))

    @contextmanager
    def _database(self) -> Iterator[sqlite3.Connection]:
        self.path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
        descriptor = os.open(self.path, os.O_CREAT | os.O_WRONLY, 0o600)
        os.close(descriptor)
        with closing(sqlite3.connect(self.path, timeout=8)) as connection:
            connection.execute("PRAGMA foreign_keys=ON")
            connection.execute("PRAGMA secure_delete=ON")
            connection.row_factory = sqlite3.Row
            connection.executescript(SCHEMA)
            with connection:
                yield connection

    def documents(self, token: str | None) -> list[dict]:
        owner = _required_owner(token)
        with self._database() as connection:
            rows = connection.execute(
                f"SELECT {DOCUMENT_FIELDS} FROM documents WHERE owner_hash = ? ORDER BY uploaded_at DESC, id",
                (owner,),
            ).fetchall()
        return [dict(row) for row in rows]

    def add(self, token: str | None, raw: bytes, filename: str, title: str = "", language: str = "auto") -> dict:
        owner = _required_owner(token)
        if language not in {"auto", "en", "kn"}:
            raise UploadError(422, "Choose Automatic, English, or Kannada for the document language.")
        if not raw or len(raw) > MAX_FILE_BYTES:
            raise UploadError(413 if raw else 422, "Upload a non-empty file up to 5 MB.")
        filename = _label(filename.replace("\\", "/").rsplit("/", 1)[-1])
        suffix = Path(filename).suffix.casefold()
        if suffix not in MEDIA_TYPES:
            raise UploadError(415, "Choose a PDF, TXT, or Markdown file.")
        if len(filename) > 180:
            filename = f"{Path(filename).stem[:174]}{suffix}"
        title = _label(title)
        if len(title) > MAX_TITLE_CHARS:
            raise UploadError(422, f"Use a title up to {MAX_TITLE_CHARS} characters.")
        title = title or Path(filename).stem[:MAX_TITLE_CHARS]
        pages, page_count = _pages(raw, suffix)
        if sum(len(text) for _, text in pages) > MAX_TEXT_CHARS:
            raise UploadError(413, f"A file can contain up to {MAX_TEXT_CHARS:,} extracted characters.")
        chunks = [(page, content) for page, text in pages for content in _text_chunks(text)]
        if not chunks:
            raise UploadError(422, "No searchable text was found. Choose a text-selectable PDF, TXT, or Markdown file.")

        identifier = str(uuid4())
        digest = sha256(raw).hexdigest()
        document_language = _language(" ".join(content for _, content in chunks)) if language == "auto" else language
        document = {
            "id": identifier, "title": title, "filename": filename, "language": document_language,
            "media_type": MEDIA_TYPES[suffix], "uploaded_at": datetime.now(UTC).isoformat(),
            "page_count": page_count, "chunk_count": len(chunks), "bytes": len(raw),
        }
        with self._database() as connection:
            connection.execute("BEGIN IMMEDIATE")
            if connection.execute(
                "SELECT 1 FROM documents WHERE owner_hash = ? AND digest = ?", (owner, digest),
            ).fetchone():
                raise UploadError(409, "This file is already in your source library.")
            count = connection.execute("SELECT COUNT(*) FROM documents WHERE owner_hash = ?", (owner,)).fetchone()[0]
            if count >= MAX_DOCUMENTS:
                raise UploadError(409, f"Your library can hold {MAX_DOCUMENTS} uploaded files. Remove a document to add another.")
            connection.execute(
                """INSERT INTO documents
                   (id, owner_hash, digest, title, filename, language, media_type, uploaded_at, page_count, chunk_count, bytes)
                   VALUES (:id, :owner_hash, :digest, :title, :filename, :language, :media_type, :uploaded_at, :page_count, :chunk_count, :bytes)""",
                {**document, "owner_hash": owner, "digest": digest},
            )
            connection.executemany(
                "INSERT INTO chunks (document_id, ordinal, page, language, text) VALUES (?, ?, ?, ?, ?)",
                [(identifier, ordinal, page, _language(content) if language == "auto" else language, content)
                 for ordinal, (page, content) in enumerate(chunks, start=1)],
            )
        return document

    def sources(self, token: str | None, document_id: str | None = None) -> tuple[Source, ...]:
        owner = library_owner(token)
        if owner is None or not self.path.exists():
            return ()
        with self._database() as connection:
            rows = connection.execute(
                """SELECT documents.id, documents.title, chunks.ordinal, chunks.page, chunks.language, chunks.text
                   FROM documents JOIN chunks ON documents.id = chunks.document_id
                   WHERE documents.owner_hash = ? AND (? IS NULL OR documents.id = ?)
                   ORDER BY documents.uploaded_at DESC, documents.id, chunks.ordinal""",
                (owner, document_id, document_id),
            ).fetchall()
        return tuple(Source(
            id=f"upload-{row['id']}-{row['ordinal']}", title=row["title"], url=UPLOAD_LINK,
            language=row["language"], text=row["text"], page=row["page"],
            origin="upload", document_id=row["id"],
        ) for row in rows)

    def delete(self, token: str | None, identifier: str) -> None:
        owner = _required_owner(token)
        with self._database() as connection:
            cursor = connection.execute("DELETE FROM documents WHERE owner_hash = ? AND id = ?", (owner, identifier))
            if cursor.rowcount != 1:
                raise UploadError(404, "This document was not found in your source library.")


def make_upload_router(store: UploadStore) -> APIRouter:
    router = APIRouter(prefix="/api/uploads")

    @router.get("")
    def documents(request: Request, response: Response):
        response.headers.update(PRIVATE_HEADERS)
        try:
            return {"documents": store.documents(request.headers.get(UPLOAD_HEADER))}
        except UploadError as exc:
            raise HTTPException(exc.status, str(exc), headers=PRIVATE_HEADERS) from exc

    @router.post("", status_code=201)
    async def upload(request: Request, response: Response):
        token = request.headers.get(UPLOAD_HEADER)
        received = 0
        response.headers.update(PRIVATE_HEADERS)

        async def bounded_receive():
            nonlocal received
            message = await request.receive()
            received += len(message.get("body", b""))
            if received > MAX_REQUEST_BYTES:
                raise MultiPartException("Upload is larger than 5 MB.")
            return message

        try:
            _required_owner(token)
            if not request.headers.get("content-type", "").lower().startswith("multipart/form-data;"):
                raise UploadError(415, "Send a multipart upload with one file.")
            bounded = Request(request.scope, bounded_receive)
            async with bounded.form(max_files=1, max_fields=2) as form:
                file = form.get("file")
                title = form.get("title", "")
                language = form.get("language", "auto")
                if not isinstance(file, UploadFile) or not isinstance(title, str) or not isinstance(language, str):
                    raise UploadError(422, "Choose one file and enter the document details as text.")
                raw = await file.read(MAX_FILE_BYTES + 1)
                return await run_in_threadpool(store.add, token, raw, file.filename or "", title, language)
        except UploadError as exc:
            raise HTTPException(exc.status, str(exc), headers=PRIVATE_HEADERS) from exc
        except StarletteHTTPException as exc:
            if received > MAX_REQUEST_BYTES:
                raise HTTPException(413, "Upload is larger than 5 MB.", headers=PRIVATE_HEADERS) from exc
            raise HTTPException(exc.status_code, exc.detail, headers=PRIVATE_HEADERS) from exc

    @router.delete("/{identifier}", status_code=204)
    def delete(identifier: str, request: Request):
        try:
            store.delete(request.headers.get(UPLOAD_HEADER), identifier)
        except UploadError as exc:
            raise HTTPException(exc.status, str(exc), headers=PRIVATE_HEADERS) from exc
        return Response(status_code=204, headers=PRIVATE_HEADERS)

    return router
