"""Verify market questions use dated provider numbers and stay in scope."""

import unittest
from unittest.mock import Mock

from fastapi.testclient import TestClient

from .engine import Ollama, Settings
from .main import create_app
from .market import MarketService
from .market_chat import MarketQuestion, parse_market_question


class MarketChatTest(unittest.TestCase):
    def setUp(self):
        self.feed = Mock(spec=MarketService)
        self.feed.lookup.return_value = {
            "status": "ok",
            "provider": {"name": "AGMARKNET", "url": "https://agmarknet.gov.in/"},
            "rows": [{
                "commodity": "Tomato", "market": "Kolar APMC", "district": "Kolar",
                "modal_price": 2540.01, "price_type": "weighted_modal", "unit": "INR/quintal",
                "reported_date": "2026-12-05", "variety": None,
            }],
        }
        self.ollama = Mock(spec=Ollama)
        self.ollama.client = Mock()
        app = create_app(Settings(vector_path=":memory:"), self.ollama, self.feed)
        self.client = self.enterContext(TestClient(app))

    def ask(self, question):
        response = self.client.post("/api/chat", json={"question": question})
        self.assertEqual(response.status_code, 200)
        return response.json()

    def test_reports_show_exact_numbers_and_dates_without_model_inference(self):
        reply = self.ask("What is the latest tomato price in Kolar?")
        self.assertEqual(reply["status"], "answered")
        self.assertIn("₹2,540.01 / quintal", reply["answer"])
        self.assertIn("2026-12-05", reply["answer"])
        self.assertIn("weighted modal", reply["answer"])
        self.assertEqual(reply["citations"][0]["id"], "agmarknet-market-prices")
        self.feed.lookup.assert_called_once_with("Tomato", "Kolar")
        self.ollama.status.assert_not_called()

    def test_kannada_market_request_and_unsupported_dates_or_locations(self):
        self.assertEqual(parse_market_question("ಕೋಲಾರದಲ್ಲಿ ಟೊಮೆಟೊ ಬೆಲೆ ಎಷ್ಟು?"), MarketQuestion("Tomato", "Kolar"))
        for question in ("What will the price of ragi be tomorrow?", "What is the tomato price in Pune?", "ಮುಂಬೈಯಲ್ಲಿ ಈರುಳ್ಳಿ ಬೆಲೆ ಎಷ್ಟು?"):
            self.assertEqual(self.ask(question)["status"], "insufficient_evidence")
        self.assertIsNone(parse_market_question("Does the Soil Health Card report fertilizer prices?"))
        self.feed.lookup.assert_not_called()

    def test_unavailable_source_returns_no_quote(self):
        self.feed.lookup.return_value = {"status": "unavailable", "rows": []}
        reply = self.ask("What are the latest onion prices?")
        self.assertEqual(reply["status"], "insufficient_evidence")
        self.assertEqual(reply["citations"], [])
        self.assertEqual(reply["tools"][0]["name"], "market_prices")
        self.assertEqual(reply["tools"][0]["status"], "error")

    def test_named_mandi_does_not_show_another_mandis_price(self):
        self.feed.lookup.return_value["rows"][0]["market"] = "Bangarpet APMC"
        reply = self.ask("What is the latest tomato price at Kolar APMC?")
        self.assertEqual(reply["status"], "insufficient_evidence")
        self.assertNotIn("Bangarpet", reply["answer"])
        self.assertEqual(reply["citations"], [])
