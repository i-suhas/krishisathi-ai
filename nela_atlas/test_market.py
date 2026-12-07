import json
import unittest
from datetime import UTC, datetime
from unittest.mock import patch

import httpx

from .market import MarketService


class ReportClock(datetime):
    @classmethod
    def now(cls, tz=None):
        instant = datetime(2026, 12, 5, 20, 30, tzinfo=UTC)
        return instant.astimezone(tz) if tz else instant.replace(tzinfo=None)


def published_row(**fields):
    return {
        "cmdt_name": "Tomato",
        "district_name": "Kolar",
        "mkt_name": "Bangarpet APMC",
        "state_name": "Karnataka",
        "status": "Reported Markets",
        "modal_price_wt": "1000.25",
        "unit_name_price": "Rs./Quintal",
        **fields,
    }


def daily_report(*rows, next_page=None):
    return httpx.Response(200, json={
        "status": "success",
        "data": {"records": list(rows)},
        "pagination": {"next_page": next_page},
    })


class MarketServiceTests(unittest.TestCase):
    def service(self, handler):
        self.enterContext(patch("nela_atlas.market.datetime", ReportClock))
        service = MarketService(httpx.Client(transport=httpx.MockTransport(handler)))
        self.addCleanup(service.close)
        return service

    def test_preserves_published_weighted_modal_and_reuses_report(self):
        requests = []

        def handler(request):
            requests.append(json.loads(request.content))
            self.assertEqual(request.method, "POST")
            self.assertEqual(request.url.path, "/v1/dashboard-data/")
            return daily_report(
                published_row(),
                published_row(cmdt_name="Ragi(Finger Millet)", modal_price_wt=3500),
                published_row(state_name="Tamil Nadu"),
                published_row(unit_name_price="Rs./kg"),
                published_row(modal_price_wt="NaN"),
                published_row(status="Nil Transaction"),
            )

        service = self.service(handler)
        result = service.lookup("ಟೊಮೇಟೊ", "ಕೋಲಾರ")
        self.assertEqual(result["status"], "ok")
        self.assertEqual(result["checked_at"], "2026-12-05T20:30:00+00:00")
        self.assertEqual(len(result["rows"]), 1)
        row = result["rows"][0]
        self.assertEqual(row["reported_date"], "2026-12-06")
        self.assertEqual(row["unit"], "INR/quintal")
        self.assertEqual(row["modal_price"], 1000.25)
        self.assertEqual(row["price_type"], "weighted_modal")
        self.assertIsNone(row["variety"])
        self.assertIsNone(row["min_price"])
        self.assertIsNone(row["max_price"])
        self.assertEqual(service.lookup("finger millet")["rows"][0]["modal_price"], 3500)
        self.assertEqual(len(requests), 1)
        self.assertEqual(requests[0]["date"], "2026-12-06")
        self.assertEqual(requests[0]["state"], [16])
        self.assertIn(65, requests[0]["commodity"])

    def test_returns_latest_matching_district_with_its_original_date(self):
        dates = []

        def handler(request):
            report_date = json.loads(request.content)["date"]
            dates.append(report_date)
            if report_date == "2026-12-06":
                return daily_report(published_row(district_name="Bengaluru", mkt_name="Bengaluru APMC"))
            return daily_report(published_row())

        result = self.service(handler).lookup("Tomato", "Kolar")
        self.assertEqual(dates, ["2026-12-06", "2026-12-05"])
        self.assertEqual(result["rows"][0]["district"], "Kolar")
        self.assertEqual(result["rows"][0]["reported_date"], "2026-12-05")

    def test_labels_older_reports_stale(self):
        def handler(request):
            if json.loads(request.content)["date"] == "2026-12-03":
                return daily_report(published_row())
            return daily_report()

        result = self.service(handler).lookup("Tomato")
        self.assertEqual(result["status"], "stale")
        self.assertTrue(result["rows"][0]["is_stale"])
        self.assertEqual(result["rows"][0]["reported_date"], "2026-12-03")

    def test_distinguishes_empty_reports_from_outages(self):
        self.assertEqual(self.service(lambda request: daily_report()).lookup("Tomato")["status"], "empty")
        outage = self.service(lambda request: httpx.Response(429)).lookup("Tomato")
        self.assertEqual(outage["status"], "unavailable")
        self.assertEqual(outage["rows"], [])

    def test_uses_provider_options_and_reads_paginated_reports(self):
        pages = []

        def handler(request):
            if request.method == "GET":
                self.assertEqual(request.url.path, "/v1/daily-price-arrival/filters")
                return httpx.Response(200, json={"data": {
                    "cmdt_data": [{"cmdt_id": 123, "cmdt_name": "Guava"}],
                    "district_data": [
                        {"id": 269, "state_id": 16, "district_name": "Yadgir"},
                        {"id": 300, "state_id": 17, "district_name": "Other State"},
                    ],
                }})
            body = json.loads(request.content)
            self.assertEqual(body["commodity"], [123])
            pages.append(body["page"])
            if body["page"] == 1:
                return daily_report(next_page=2)
            return daily_report(published_row(cmdt_name="Guava", district_name="Yadgir", mkt_name="Yadgir APMC"))

        service = self.service(handler)
        options = service.options()
        self.assertIn("Guava", options["commodities"])
        self.assertIn("Yadgir", options["districts"])
        self.assertNotIn("Other State", options["districts"])
        result = service.lookup("guava", "yadgir")
        self.assertEqual(result["status"], "ok")
        self.assertEqual(result["rows"][0]["commodity"], "Guava")
        self.assertEqual(pages, [1, 2])
