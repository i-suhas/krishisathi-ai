"""Recognize specific mandi-price requests and format only provider records."""

from dataclasses import dataclass
import re
from typing import Literal


CROPS = {
    "Tomato": ("tomato", "tomatoes", "ಟೊಮೆಟೊ", "ಟೊಮೇಟೊ"),
    "Onion": ("onion", "onions", "ಈರುಳ್ಳಿ"),
    "Ragi": ("ragi", "finger millet", "ರಾಗಿ"),
    "Maize": ("maize", "corn", "ಮೆಕ್ಕೆಜೋಳ"),
    "Paddy": ("paddy", "ಭತ್ತ"),
    "Potato": ("potato", "potatoes", "ಆಲೂಗಡ್ಡೆ"),
    "Arecanut": ("arecanut", "areca nut", "betel nut", "ಅಡಿಕೆ"),
    "Groundnut": ("groundnut", "peanut", "peanuts", "ಕಡಲೆಕಾಯಿ", "ಶೇಂಗಾ"),
}
DISTRICTS = {
    "Bengaluru": ("bengaluru", "bangalore", "ಬೆಂಗಳೂರು", "ಬೆಂಗಳೂರ"),
    "Bengaluru Rural": ("bengaluru rural", "bangalore rural", "ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ"),
    "Bengaluru South": ("bengaluru south", "bangalore south", "ramanagara", "ಬೆಂಗಳೂರು ದಕ್ಷಿಣ", "ರಾಮನಗರ"),
    "Belagavi": ("belagavi", "belgaum", "ಬೆಳಗಾವಿ"),
    "Dharwad": ("dharwad", "hubballi", "hubli", "ಧಾರವಾಡ", "ಹುಬ್ಬಳ್ಳಿ"),
    "Kolar": ("kolar", "ಕೋಲಾರ"),
    "Mandya": ("mandya", "ಮಂಡ್ಯ"),
    "Mysuru": ("mysuru", "mysore", "ಮೈಸೂರು", "ಮೈಸೂರ"),
    "Shivamogga": ("shivamogga", "shimoga", "ಶಿವಮೊಗ್ಗ"),
    "Tumakuru": ("tumakuru", "tumkur", "ತುಮಕೂರು", "ತುಮಕೂರ"),
    "Vijayapura": ("vijayapura", "bijapur", "ವಿಜಯಪುರ"),
}
PRICE = re.compile(r"\b(?:prices?|rate|rates|bhav)\b|ಬೆಲೆ|ದರ", re.I)
MANDI = re.compile(r"\b(?:mandi|apmc|market|wholesale)\b|ಮಂಡಿ|ಮಾರುಕಟ್ಟೆ|ಸಗಟು", re.I)
UNSUPPORTED = re.compile(r"\b(?:fertili[sz]ers?|insecticides?|pesticides?|soil health card|seed cost|msp)\b|ಗೊಬ್ಬರ|ಕೀಟನಾಶಕ|ಮಣ್ಣಿನ ಆರೋಗ್ಯ ಚೀಟಿ", re.I)
OTHER_QUOTE = re.compile(
    r"\b(?:retail|futures?|forecast|predict\w*|yesterday|tomorrow|historical|hourly|intraday|last|next|export)\b"
    r"|\b\d{4}-\d{2}-\d{2}\b|ಚಿಲ್ಲರೆ|ನಿನ್ನೆ|ನಾಳೆ|ಮುಂದಿನ|ಕಳೆದ|ಮುನ್ಸೂಚನೆ", re.I,
)
PLACE = re.compile(r"\b(?:in|at|near|around)\s+([a-z][a-z ]*)", re.I)
KANNADA_PLACE = re.compile(r"[\u0c80-\u0cff]+ಲ್ಲಿ(?=$|[^\u0c80-\u0cff])")
STATE_OR_UNIT = re.compile(r"^(?:karnataka|indian rupees?|rupees?|inr|quintals?|kg|kilograms?|market|mandi|the market)\b", re.I)


def _matching_aliases(question: str, options: dict[str, tuple[str, ...]]) -> set[str]:
    aliases = {alias: value for value, names in options.items() for alias in names}
    patterns = []
    for alias in sorted(aliases, key=len, reverse=True):
        pattern = re.escape(alias)
        patterns.append(rf"\b{pattern}\b" if alias.isascii() else pattern)
    return {aliases[match.group()] for match in re.finditer("|".join(patterns), question.casefold())}


@dataclass(frozen=True)
class MarketQuestion:
    commodity: str | None = None
    district: str | None = None
    issue: Literal["commodity", "district", "scope"] | None = None
    market: str | None = None


def parse_market_question(question: str) -> MarketQuestion | None:
    if not PRICE.search(question) or UNSUPPORTED.search(question):
        return None
    crops = _matching_aliases(question, CROPS)
    if not crops and not MANDI.search(question):
        return None
    if OTHER_QUOTE.search(question):
        return MarketQuestion(issue="scope")
    if len(crops) != 1:
        return MarketQuestion(issue="commodity")

    districts = _matching_aliases(question, DISTRICTS)
    if len(districts) > 1:
        return MarketQuestion(issue="district")
    if any(
        not STATE_OR_UNIT.match(match.group(1)) and not _matching_aliases(match.group(1), DISTRICTS)
        for match in PLACE.finditer(question)
    ):
        return MarketQuestion(issue="district")
    if any(
        not mention.startswith(("ಕರ್ನಾಟಕ", "ಮಾರುಕಟ್ಟೆ", "ಮಂಡಿ")) and not _matching_aliases(mention, DISTRICTS)
        for mention in KANNADA_PLACE.findall(question)
    ):
        return MarketQuestion(issue="district")
    district = next(iter(districts), None)
    market = None
    if district:
        for alias in sorted(DISTRICTS[district], key=len, reverse=True):
            if alias.isascii() and re.search(rf"\b{re.escape(alias)}\s+apmc\b", question, re.I):
                market = "Ramanagara APMC" if alias == "ramanagara" else f"{district} APMC"
                break
    return MarketQuestion(next(iter(crops)), district, market=market)


def market_answer(language: str, result: dict) -> str:
    intro = "Latest published Karnataka wholesale reports" if language == "en" else "ಕರ್ನಾಟಕದ ಇತ್ತೀಚಿನ ಪ್ರಕಟಿತ ಸಗಟು ಮಾರುಕಟ್ಟೆ ದರಗಳು"
    lines = [intro]
    for row in result["rows"][:4]:
        weighted = row.get("price_type") == "weighted_modal"
        labels = ("weighted modal", "modal") if language == "en" else ("ತೂಕಿತ ಸಾಮಾನ್ಯ ದರ", "ಸಾಮಾನ್ಯ ದರ")
        label = labels[0] if weighted else labels[1]
        price = f"{row['modal_price']:,.2f}".rstrip("0").rstrip(".")
        variety = f" ({row['variety']})" if row.get("variety") else ""
        unit = row["unit"].removeprefix("INR/")
        if language == "kn" and unit == "quintal":
            unit = "ಕ್ವಿಂಟಲ್"
        lines.append(
            f"{row['market']}, {row['district']} · {row['commodity']}{variety} · "
            f"₹{price} / {unit} ({label}) · {row['reported_date']}"
        )
    return "\n\n".join(lines)
