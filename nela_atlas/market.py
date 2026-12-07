"""Public AGMARKNET wholesale market reports for Karnataka."""

from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from decimal import Decimal, InvalidOperation
import re
from threading import RLock
from time import monotonic, sleep
from typing import Annotated
import unicodedata
from zoneinfo import ZoneInfo

import httpx
from fastapi import APIRouter, Query


PROVIDER = {"name": "AGMARKNET, Government of India", "url": "https://agmarknet.gov.in/"}
BASE_URL = "https://api.agmarknet.gov.in/v1/"
HEADERS = {"User-Agent": "Mozilla/5.0", "Accept": "application/json"}
KARNATAKA_ID = 16
REPORT_DAYS = 5
FRESH_DAYS = 2
REPORT_TTL_SECONDS = 300
OPTIONS_TTL_SECONDS = 3600
PAGE_SIZE = 100
MAX_PAGES = 3
MAX_ROWS = 60
INDIA = ZoneInfo("Asia/Kolkata")


@dataclass(frozen=True)
class MarketOption:
    id: int
    name: str


LAUNCH_COMMODITIES = (
    MarketOption(65, "Tomato"), MarketOption(23, "Onion"), MarketOption(30, "Ragi"),
    MarketOption(24, "Potato"), MarketOption(2, "Paddy Common"), MarketOption(4, "Maize"),
    MarketOption(118, "Arecanut"), MarketOption(10, "Groundnut"),
)
LAUNCH_DISTRICTS = (
    MarketOption(243, "Bengaluru"), MarketOption(258, "Kolar"), MarketOption(263, "Mysuru"),
    MarketOption(244, "Belagavi"), MarketOption(261, "Mandya"), MarketOption(252, "Dharwad"),
    MarketOption(266, "Shivamogga"), MarketOption(727, "Bengaluru Rural"),
    MarketOption(728, "Bengaluru South"), MarketOption(267, "Tumakuru"), MarketOption(247, "Vijayapura"),
)
COMMODITY_ALIASES = {
    "ಟೊಮೇಟೊ": "Tomato", "ಟೊಮ್ಯಾಟೊ": "Tomato", "ಟೊಮೆಟೊ": "Tomato", "tomatoes": "Tomato",
    "ಈರುಳ್ಳಿ": "Onion", "ರಾಗಿ": "Ragi", "finger millet": "Ragi", "ragi(finger millet)": "Ragi",
    "ಆಲೂಗಡ್ಡೆ": "Potato", "potatoes": "Potato", "paddy(common)": "Paddy Common", "paddy": "Paddy Common",
    "ಭತ್ತ": "Paddy Common", "corn": "Maize", "ಮೆಕ್ಕೆಜೋಳ": "Maize",
    "arecanut(betelnut/supari)": "Arecanut", "areca nut": "Arecanut", "betel nut": "Arecanut", "ಅಡಿಕೆ": "Arecanut",
    "peanut": "Groundnut", "peanuts": "Groundnut", "ಕಡಲೆಕಾಯಿ": "Groundnut", "ಶೇಂಗಾ": "Groundnut",
}
DISTRICT_ALIASES = {
    "bangalore": "Bengaluru", "ಬೆಂಗಳೂರು": "Bengaluru", "mysore": "Mysuru", "ಮೈಸೂರು": "Mysuru",
    "ಕೋಲಾರ": "Kolar", "belgaum": "Belagavi", "ಬೆಳಗಾವಿ": "Belagavi", "ಮಂಡ್ಯ": "Mandya",
    "ಧಾರವಾಡ": "Dharwad", "shivamoga": "Shivamogga", "shimoga": "Shivamogga", "ಶಿವಮೊಗ್ಗ": "Shivamogga",
    "bangalore rural": "Bengaluru Rural", "ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ": "Bengaluru Rural",
    "bangalore south": "Bengaluru South", "ಬೆಂಗಳೂರು ದಕ್ಷಿಣ": "Bengaluru South",
    "tumkur": "Tumakuru", "ತುಮಕೂರು": "Tumakuru", "bijapur": "Vijayapura", "ವಿಜಯಪುರ": "Vijayapura",
}
QUINTAL_UNITS = {"rsquintal", "rsperquintal", "inrquintal", "inrperquintal", "rupeesperquintal"}


class MarketFeedError(Exception):
    """The upstream public report was not available or did not match its schema."""


@dataclass(frozen=True)
class DailyReport:
    rows: tuple[dict, ...]
    checked_at: str
    expires_at: float


def _normalize(value: str) -> str:
    return " ".join(unicodedata.normalize("NFKC", value).casefold().split())


def _option_map(options: tuple[MarketOption, ...]) -> dict[str, MarketOption]:
    return {_normalize(option.name): option for option in options}


def _name(value: object) -> str:
    return value.strip() if isinstance(value, str) and 0 < len(value.strip()) <= 150 else ""


def _positive_price(value: object) -> float | None:
    if value is None or isinstance(value, bool):
        return None
    try:
        price = Decimal(str(value).replace(",", ""))
    except InvalidOperation:
        return None
    return float(price) if price.is_finite() and 0 < price <= 100_000_000 else None


def normalize_market_row(record: dict, report_date: date) -> dict | None:
    if record.get("status") != "Reported Markets" or _normalize(_name(record.get("state_name"))) != "karnataka":
        return None
    commodity = _name(record.get("cmdt_name"))
    district = _name(record.get("district_name"))
    market = _name(record.get("mkt_name"))
    original_unit = _name(record.get("unit_name_price"))
    price = _positive_price(record.get("modal_price_wt"))
    if not (commodity and district and market and price is not None):
        return None
    if re.sub(r"[^a-z]", "", original_unit.casefold()) not in QUINTAL_UNITS:
        return None
    return {
        "commodity": COMMODITY_ALIASES.get(_normalize(commodity), commodity),
        "district": DISTRICT_ALIASES.get(_normalize(district), district),
        "market": market, "variety": None,
        "reported_date": report_date.isoformat(), "currency": "INR", "unit": "INR/quintal",
        "modal_price": price, "min_price": None, "max_price": None,
        "price_type": "weighted_modal", "original_unit": original_unit,
    }


def _reply(status: str, checked_at: str, rows: list[dict] | None = None, message: str | None = None) -> dict:
    return {"status": status, "provider": PROVIDER, "checked_at": checked_at, "rows": rows or [], "message": message}


class MarketService:
    def __init__(self, client: httpx.Client | None = None):
        self.client = client or httpx.Client(base_url=BASE_URL, headers=HEADERS, timeout=httpx.Timeout(6.0, connect=2.0))
        self.lock = RLock()
        self._commodities = _option_map(LAUNCH_COMMODITIES)
        self._districts = _option_map(LAUNCH_DISTRICTS)
        self._options_checked = 0.0
        self._options_loaded = False
        self._reports: dict[tuple[date, tuple[int, ...]], DailyReport] = {}

    def close(self) -> None:
        self.client.close()

    def _fetch(self, method: str, route: str, **kwargs) -> dict:
        for attempt in range(2):
            try:
                response = self.client.request(method, BASE_URL + route, headers=HEADERS, **kwargs)
                if response.status_code in {502, 503, 504} and not attempt:
                    sleep(0.15)
                    continue
                response.raise_for_status()
                payload = response.json()
                if isinstance(payload, dict):
                    return payload
                raise MarketFeedError("Unexpected AGMARKNET response.")
            except (httpx.TimeoutException, httpx.NetworkError):
                if not attempt:
                    continue
                raise MarketFeedError("AGMARKNET did not respond in time.") from None
            except (httpx.HTTPError, ValueError):
                raise MarketFeedError("AGMARKNET report unavailable.") from None
        raise MarketFeedError("AGMARKNET report unavailable.")

    def _load_options(self) -> None:
        with self.lock:
            now = monotonic()
            if now < self._options_checked:
                return
            try:
                payload = self._fetch("GET", "daily-price-arrival/filters")
                data = payload["data"]
                commodity_rows = data["cmdt_data"]
                district_rows = data["district_data"]
                if not isinstance(commodity_rows, list) or not isinstance(district_rows, list):
                    raise MarketFeedError("AGMARKNET filters are unavailable.")
                commodities = tuple(
                    MarketOption(row["cmdt_id"], _name(row.get("cmdt_name"))) for row in commodity_rows
                    if isinstance(row, dict) and type(row.get("cmdt_id")) is int and row["cmdt_id"] < 100000 and _name(row.get("cmdt_name"))
                )
                districts = tuple(
                    MarketOption(row["id"], _name(row.get("district_name"))) for row in district_rows
                    if isinstance(row, dict) and row.get("state_id") == KARNATAKA_ID and type(row.get("id")) is int and _name(row.get("district_name"))
                )
                if not commodities or not districts:
                    raise MarketFeedError("AGMARKNET filters are unavailable.")
                self._commodities.update(_option_map(commodities))
                self._districts.update(_option_map(districts))
                self._options_loaded = True
                self._options_checked = now + OPTIONS_TTL_SECONDS
            except (KeyError, TypeError, MarketFeedError):
                self._options_checked = now + REPORT_TTL_SECONDS

    def options(self) -> dict:
        self._load_options()
        with self.lock:
            preferred = {option.id for option in LAUNCH_COMMODITIES}
            commodities = [option.name for option in LAUNCH_COMMODITIES]
            commodities.extend(sorted({option.name for option in self._commodities.values() if option.id not in preferred}))
            return {
                "status": "ok" if self._options_loaded else "unavailable", "provider": PROVIDER,
                "commodities": commodities,
                "districts": sorted({option.name for option in self._districts.values()}),
            }

    def resolve_commodity(self, value: str) -> MarketOption | None:
        key = _normalize(value)
        key = _normalize(COMMODITY_ALIASES.get(key, key))
        option = self._commodities.get(key)
        if option is None:
            self._load_options()
            option = self._commodities.get(key)
        return option

    def resolve_district(self, value: str) -> MarketOption | None:
        key = _normalize(value)
        key = _normalize(DISTRICT_ALIASES.get(key, key))
        option = self._districts.get(key)
        if option is None:
            self._load_options()
            option = self._districts.get(key)
        return option

    def _get_daily_report(self, report_date: date, commodity_ids: tuple[int, ...]) -> DailyReport:
        key = (report_date, commodity_ids)
        with self.lock:
            now = monotonic()
            cached = self._reports.get(key)
            if cached is not None and cached.expires_at > now:
                return cached
            normalized = []
            for page in range(1, MAX_PAGES + 1):
                payload = self._fetch("POST", "dashboard-data/", json={
                    "dashboard": "market_details_sp", "date": report_date.isoformat(),
                    "state": [KARNATAKA_ID], "commodity": list(commodity_ids),
                    "limit": PAGE_SIZE, "page": page, "format": "json",
                })
                data = payload.get("data")
                pagination = payload.get("pagination")
                records = data.get("records") if isinstance(data, dict) else None
                if payload.get("status") != "success" or not isinstance(records, list) or not isinstance(pagination, dict):
                    raise MarketFeedError("AGMARKNET daily report schema is unavailable.")
                for record in records:
                    if isinstance(record, dict) and (row := normalize_market_row(record, report_date)) is not None:
                        normalized.append(row)
                if not pagination.get("next_page"):
                    break
                if page == MAX_PAGES:
                    raise MarketFeedError("AGMARKNET daily report exceeded the supported page limit.")
            checked_at = datetime.now(UTC).isoformat()
            result = DailyReport(tuple(normalized), checked_at, now + REPORT_TTL_SECONDS)
            self._reports = {k: v for k, v in self._reports.items() if k[0] >= report_date - timedelta(days=REPORT_DAYS + 1)}
            if len(self._reports) >= 64:
                self._reports.pop(next(iter(self._reports)))
            self._reports[key] = result
            return result

    def lookup(self, commodity: str, district: str | None = None) -> dict:
        now = datetime.now(UTC)
        today = now.astimezone(INDIA).date()
        crop = self.resolve_commodity(commodity)
        region = self.resolve_district(district) if district and district.strip() else None
        if crop is None or (district and district.strip() and region is None):
            message = "Choose a commodity and district listed in the AGMARKNET filters."
            return _reply("empty" if self._options_loaded else "unavailable", now.isoformat(), message=message)
        launch_ids = tuple(sorted(option.id for option in LAUNCH_COMMODITIES))
        commodity_ids = launch_ids if crop.id in launch_ids else (crop.id,)
        checked_at = now.isoformat()
        for age in range(REPORT_DAYS):
            report_date = today - timedelta(days=age)
            try:
                report = self._get_daily_report(report_date, commodity_ids)
            except MarketFeedError:
                return _reply("unavailable", datetime.now(UTC).isoformat(), message="AGMARKNET couldn’t be reached or did not return a usable report. Try again shortly.")
            checked_at = report.checked_at
            matches = [
                {**row, "is_stale": age > FRESH_DAYS} for row in report.rows
                if _normalize(row["commodity"]) == _normalize(crop.name)
                and (region is None or _normalize(row["district"]) == _normalize(region.name))
            ]
            if matches:
                matches.sort(key=lambda row: (row["district"], row["market"]))
                status = "stale" if age > FRESH_DAYS else "ok"
                message = "These are older market reports. No more recent matching report was available." if status == "stale" else None
                return _reply(status, checked_at, matches[:MAX_ROWS], message)
        return _reply("empty", checked_at, message=f"AGMARKNET had no verified matching Karnataka prices in the last {REPORT_DAYS} local dates.")


def market_router(service: MarketService) -> APIRouter:
    router = APIRouter()

    @router.get("/api/market-options")
    def options():
        return service.options()

    @router.get("/api/market-prices")
    def prices(
        commodity: Annotated[str, Query(min_length=1, max_length=80)] = "Tomato",
        district: Annotated[str | None, Query(max_length=80)] = None,
    ):
        return service.lookup(commodity, district)

    return router
