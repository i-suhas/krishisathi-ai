"""Exercise document ingestion, citations and browser-library isolation."""

from io import BytesIO
from pathlib import Path
import sqlite3
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch
from uuid import uuid4

from fastapi import FastAPI
from fastapi.testclient import TestClient
from pypdf import PdfWriter
from pypdf.generic import DecodedStreamObject, DictionaryObject, NameObject

from .uploads import MAX_FILE_BYTES, MAX_REQUEST_BYTES, UPLOAD_HEADER, UploadStore, make_upload_router


def text_pdf(*lines: str, encrypted=False) -> bytes:
    writer = PdfWriter()
    for line in lines:
        page = writer.add_blank_page(width=300, height=300)
        if not line:
            continue
        font = DictionaryObject({
            NameObject("/Type"): NameObject("/Font"), NameObject("/Subtype"): NameObject("/Type1"),
            NameObject("/BaseFont"): NameObject("/Helvetica"),
        })
        page[NameObject("/Resources")] = DictionaryObject({
            NameObject("/Font"): DictionaryObject({NameObject("/F1"): font}),
        })
        contents = DecodedStreamObject()
        contents.set_data(f"BT /F1 12 Tf 20 220 Td ({line}) Tj ET".encode("ascii"))
        page.replace_contents(contents)
    if encrypted:
        writer.encrypt("test upload password")
    output = BytesIO()
    writer.write(output)
    return output.getvalue()


class UploadTest(TestCase):
    def setUp(self):
        directory = self.enterContext(TemporaryDirectory())
        self.path = Path(directory) / "uploads.sqlite3"
        self.store = UploadStore(self.path)
        self.owner = str(uuid4())
        self.other_owner = str(uuid4())
        self.headers = {UPLOAD_HEADER: self.owner}
        self.other_headers = {UPLOAD_HEADER: self.other_owner}
        app = FastAPI()
        app.include_router(make_upload_router(self.store))
        self.client = self.enterContext(TestClient(app))

    def upload(self, filename, content, fields=None, headers=None):
        return self.client.post(
            "/api/uploads", files={"file": (filename, content)}, data=fields or {},
            headers=self.headers if headers is None else headers,
        )

    def test_private_file_can_be_listed_retrieved_and_deleted(self):
        document_text = "The Nandi demonstration farm uses purple gauge boxes."
        response = self.upload("../../field-notes.md", document_text.encode(), {"title": "Trial notes"})
        self.assertEqual(response.status_code, 201, response.text)
        self.assertEqual(response.headers["cache-control"], "no-store")
        document = response.json()
        self.assertEqual(document["filename"], "field-notes.md")
        self.assertEqual(document["title"], "Trial notes")
        self.assertIsNone(document["page_count"])
        self.assertEqual(document["chunk_count"], 1)
        self.assertEqual(self.client.get("/api/uploads", headers=self.headers).json(), {"documents": [document]})
        self.assertEqual(self.client.get("/api/uploads", headers=self.other_headers).json(), {"documents": []})
        self.assertEqual(self.store.sources(self.other_owner, document["id"]), ())
        self.assertEqual(self.store.sources(self.owner, str(uuid4())), ())
        source, = self.store.sources(self.owner, document["id"])
        self.assertEqual(source.text, document_text)
        self.assertEqual(source.origin, "upload")
        self.assertEqual(source.document_id, document["id"])
        self.assertEqual(source.id, self.store.sources(self.owner)[0].id)
        self.assertNotIn(self.owner.encode(), self.path.read_bytes())
        route = f"/api/uploads/{document['id']}"
        self.assertEqual(self.client.delete(route, headers=self.other_headers).status_code, 404)
        self.assertEqual(self.client.delete(route, headers=self.headers).status_code, 204)
        self.assertEqual(self.store.sources(self.owner), ())
        with sqlite3.connect(self.path) as database:
            self.assertEqual(database.execute("SELECT COUNT(*) FROM chunks").fetchone()[0], 0)

    def test_pdf_keeps_original_page_numbers(self):
        phrase = "The monitoring schedule starts on the second page."
        response = self.upload("guide.pdf", text_pdf("", phrase))
        self.assertEqual(response.status_code, 201, response.text)
        document = response.json()
        self.assertEqual(document["page_count"], 2)
        source, = self.store.sources(self.owner, document["id"])
        self.assertEqual(source.text, phrase)
        self.assertEqual(source.page, 2)

    def test_rejects_unsupported_or_unreadable_files(self):
        for filename, raw, status in (
            ("archive.zip", b"This is not a text upload", 415),
            ("malformed.pdf", b"This is not a PDF", 422),
            ("empty.pdf", text_pdf(""), 422),
            ("locked.pdf", text_pdf("Locked content", encrypted=True), 422),
            ("invalid.txt", b"\xff\xfe", 422),
            ("blank.md", b"  \n", 422),
        ):
            with self.subTest(filename=filename):
                self.assertEqual(self.upload(filename, raw).status_code, status)

    def test_rejects_oversized_files_and_multipart_bodies(self):
        self.assertEqual(self.upload("huge.txt", b"x" * (MAX_FILE_BYTES + 1)).status_code, 413)
        self.assertEqual(self.upload("huge.txt", b"x" * (MAX_REQUEST_BYTES + 1)).status_code, 413)
        self.assertEqual(self.client.get("/api/uploads", headers=self.headers).json(), {"documents": []})

    def test_rejects_invalid_browser_keys_and_duplicate_files(self):
        self.assertEqual(self.client.get("/api/uploads").status_code, 401)
        self.assertEqual(self.upload("notes.txt", b"A text document", headers={UPLOAD_HEADER: "broken"}).status_code, 401)
        self.assertEqual(self.upload("notes.txt", b"A text document").status_code, 201)
        self.assertEqual(self.upload("same.txt", b"A text document").status_code, 409)
        self.assertEqual(self.upload("same.txt", b"A text document", headers=self.other_headers).status_code, 201)

    def test_upload_quota_is_scoped_and_kannada_is_detected(self):
        phrase = "ಮಣ್ಣಿನಲ್ಲಿ ತೇವಾಂಶ ಉಳಿಸಲು ಸಾವಯವ ಪದಾರ್ಥ ಸಹಾಯಕವಾಗಿದೆ."
        with patch("nela_atlas.uploads.MAX_DOCUMENTS", 1):
            response = self.upload("soil.txt", phrase.encode("utf-8"))
            self.assertEqual(response.status_code, 201)
            self.assertEqual(response.json()["language"], "kn")
            self.assertEqual(self.store.sources(self.owner)[0].language, "kn")
            self.assertEqual(self.upload("second.txt", b"Another document.").status_code, 409)
            self.assertEqual(self.upload("second.txt", b"Another document.", headers=self.other_headers).status_code, 201)
