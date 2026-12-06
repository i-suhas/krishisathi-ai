"""Check that uploaded evidence stays private and keeps attribution through chat."""

from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock
from uuid import uuid4

from fastapi.testclient import TestClient

from .engine import Settings
from .main import create_app
from .market import MarketService
from .test_atlas import FakeOllama
from .uploads import UploadStore


class UploadChatTest(unittest.TestCase):
    def setUp(self):
        root = Path(self.enterContext(TemporaryDirectory()))
        settings = Settings(vector_path=":memory:")
        self.market = Mock(spec=MarketService)
        app = create_app(settings, FakeOllama(settings), self.market, UploadStore(root / "uploads.sqlite3"))
        self.client = self.enterContext(TestClient(app))
        self.headers = {"X-Atlas-Library": str(uuid4())}
        self.other_headers = {"X-Atlas-Library": str(uuid4())}

    def upload(self, text):
        response = self.client.post("/api/uploads", headers=self.headers, files={
            "file": ("Field notes.txt", text.encode("utf-8"), "text/plain"),
        })
        self.assertEqual(response.status_code, 201, response.text)
        return response.json()["id"]

    def ask(self, question, document_id=None, headers=None, status=200):
        response = self.client.post("/api/chat", headers=headers or self.headers, json={
            "question": question, "document_id": document_id,
        })
        self.assertEqual(response.status_code, status, response.text)
        self.assertEqual(response.headers["cache-control"], "no-store")
        return response.json()

    def test_upload_citations_isolation_and_removal(self):
        sentence = "The irrigation pump inspection interval is ninety days."
        identifier = self.upload(sentence)
        question = "What is the irrigation pump inspection interval in the uploaded document?"
        result = self.ask(question, identifier)
        self.assertEqual(result["status"], "answered")
        self.assertEqual(result["answer"], sentence)
        self.assertEqual(result["citations"][0]["document_id"], identifier)
        self.assertEqual(result["evidence"][0]["origin"], "upload")
        self.assertNotIn(sentence, str(self.ask(question, identifier, self.other_headers, status=404)))
        self.assertNotIn("Field notes", self.client.get("/api/sources").text)

        deletion = self.client.delete(f"/api/uploads/{identifier}", headers=self.headers)
        self.assertEqual(deletion.status_code, 204)
        self.assertNotIn(sentence, str(self.ask(question, identifier, status=404)))

    def test_focused_price_is_a_document_quote_and_does_not_call_live_market(self):
        sentence = "The tomato price in Kolar is 1200 rupees per quintal in this contract."
        identifier = self.upload(sentence)
        result = self.ask("What is the tomato price in Kolar?", identifier)
        self.assertEqual(result["answer"], sentence)
        self.assertEqual(result["citations"][0]["origin"], "upload")
        self.assertEqual(result["tools"], [])
        self.market.lookup.assert_not_called()

    def test_overview_is_bounded_to_one_document_and_exact_passages(self):
        sentence = "The irrigation pump inspection interval is ninety days."
        identifier = self.upload(sentence)
        self.upload("The collection meeting takes place once a month.")
        self.assertEqual(self.ask("Summarize my uploaded document")["status"], "insufficient_evidence")
        selected = self.ask("Summarize this document", identifier)
        self.assertEqual(selected["answer"], sentence)
        self.assertEqual(selected["answer_mode"], "extractive")
        self.assertEqual(selected["citations"][0]["document_id"], identifier)
