"""Verify wildlife report drafts without contacting a real office."""

import unittest
from urllib.parse import parse_qs, urlparse

from fastapi import FastAPI
from fastapi.testclient import TestClient

from .wildlife import wildlife_router


class WildlifeReportTest(unittest.TestCase):
    def setUp(self):
        app = FastAPI()
        app.include_router(wildlife_router())
        self.client = self.enterContext(TestClient(app))

    def test_official_handoff_links(self):
        contact = self.client.get("/api/wildlife/contact").json()
        self.assertEqual(contact["phone"], "1926")
        self.assertEqual(contact["emergency_phone"], "112")
        self.assertEqual(contact["portal_url"], "https://kfd1926helpline.in/")
        self.assertEqual(contact["whatsapp_url"], "https://wa.me/916363308040")

    def test_sighting_draft_contains_only_provided_detail_and_fixed_recipient(self):
        response = self.client.post("/api/wildlife/report", json={
            "species": "elephant", "landmark": "Test forest boundary",
            "latitude": 12.9521234, "longitude": 77.3005678, "accuracy_m": 18,
            "observed_at": "2026-12-07T05:00:00Z", "notes": "Two animals & moving west. ಆನೆ",
        })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers["cache-control"], "no-store")
        draft = response.json()
        self.assertEqual(draft["status"], "draft")
        self.assertIn("12.952123, 77.300568", draft["summary"])
        self.assertIn("https://www.google.com/maps?q=12.952123,77.300568", draft["summary"])
        self.assertIn("07 Dec 2026, 10:30 IST", draft["summary"])
        self.assertIn("Two animals & moving west. ಆನೆ", draft["summary"])
        handoff = urlparse(draft["whatsapp_url"])
        self.assertEqual((handoff.scheme, handoff.netloc, handoff.path), ("https", "wa.me", "/916363308040"))
        self.assertEqual(parse_qs(handoff.query)["text"], [draft["summary"]])

    def test_can_use_landmark_without_gps(self):
        response = self.client.post("/api/wildlife/report", json={"species": "unknown", "landmark": "Test village boundary"})
        self.assertEqual(response.status_code, 200)
        self.assertIn("Test village boundary", response.json()["summary"])
        self.assertNotIn("Reported GPS", response.json()["summary"])

    def test_invalid_location_or_species_is_rejected(self):
        for payload in (
            {"species": "bear"},
            {"species": "leopard", "latitude": 12.9, "landmark": "Test landmark"},
            {"species": "elephant", "latitude": 91, "longitude": 77},
            {"species": "bear", "landmark": "Test landmark", "accuracy_m": 25},
            {"species": "fake", "landmark": "Test landmark"},
            {"species": "cheetah", "landmark": "Test landmark", "send": True},
        ):
            with self.subTest(payload=payload):
                self.assertEqual(self.client.post("/api/wildlife/report", json=payload).status_code, 422)
