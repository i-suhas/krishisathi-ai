"""Exercise the Field Brief and keep live tools inside their stated scope."""

import unittest
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
import httpx

from .engine import Settings, load_sources
from .field_brief import field_brief_router
from .tools import calculator_request, requested_weather, weather_scope_issue


class BriefTest(unittest.TestCase):
    def setUp(self):
        self.sources = load_sources(Settings().knowledge_path)
        self.http = self.enterContext(httpx.Client())
        app = FastAPI()
        app.include_router(field_brief_router(self.sources, True, self.http))
        self.client = self.enterContext(TestClient(app))

    def test_steps_are_exact_source_text_in_the_requested_language(self):
        response = self.client.post("/api/field-brief", json={"topic": "paddy_water", "language": "kn"})
        self.assertEqual(response.status_code, 200)
        brief = response.json()
        source = next(item for item in self.sources if item.id == "paddy-water-kn")
        self.assertGreaterEqual(len(brief["steps"]), 2)
        for step in brief["steps"]:
            self.assertEqual(step["source_id"], source.id)
            self.assertEqual(step["url"], source.url)
            self.assertIn(step["text"], source.text)
        self.assertIsNone(brief["weather"])

    def test_weather_stays_separate_from_crop_checks(self):
        weather = {"city": "Mysuru", "temperature_c": 28.4, "precipitation_mm": 0.0,
                   "wind_kmh": 12.9, "time": "2026-12-05T14:00"}
        with patch("nela_atlas.field_brief.fetch_weather", return_value=weather):
            brief = self.client.post("/api/field-brief", json={"topic": "drip_check", "city": "mysuru"}).json()
        self.assertEqual(brief["weather_status"], "available")
        self.assertEqual(brief["weather"], weather)
        self.assertEqual(brief["sources"][-1]["id"], "open-meteo")
        self.assertTrue(all(step["source_id"] == "drip-irrigation-en" for step in brief["steps"]))

    def test_brief_survives_weather_outage(self):
        with patch("nela_atlas.field_brief.fetch_weather", side_effect=httpx.ReadTimeout("weather offline")):
            brief = self.client.post("/api/field-brief", json={"topic": "soil_test", "city": "mysuru"}).json()
        self.assertEqual(brief["weather_status"], "unavailable")
        self.assertIsNone(brief["weather"])
        self.assertTrue(brief["steps"])

    def test_unknown_cities_and_topics_are_rejected(self):
        self.assertEqual(self.client.post("/api/field-brief", json={"topic": "paddy_water", "city": "delhi"}).status_code, 422)
        self.assertEqual(self.client.post("/api/field-brief", json={"topic": "unknown"}).status_code, 422)


class ToolScopeTest(unittest.TestCase):
    def test_weather_stays_in_the_requested_time_and_place(self):
        self.assertEqual(requested_weather("ಮೈಸೂರಿನ ಇಂದಿನ ಹವಾಮಾನ ಹೇಗಿದೆ?")[0], "Mysuru")
        self.assertEqual(weather_scope_issue("What is the weather in Mysuru tomorrow?"), "period")
        self.assertEqual(weather_scope_issue("What is the weather in Mysuru or Bengaluru?"), "location")
        self.assertIsNone(requested_weather("What is the weather in Mysuru tomorrow?"))
        self.assertIsNone(weather_scope_issue("Where does IMD publish the Bengaluru weather forecast bulletin?"))

    def test_volume_calculation_requires_a_conversion_question(self):
        self.assertEqual(calculator_request("How many litres is 8 mm over 25 m²?"), ("8 * 25", "200", "L"))
        self.assertIsNone(calculator_request("Should I apply 8 mm daily to my 25 m² paddy plot?"))
