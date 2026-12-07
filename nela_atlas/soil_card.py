"""Extract labelled soil measurements from one uploaded document."""

from collections.abc import Sequence
from dataclasses import dataclass
from decimal import Decimal
import re
import unicodedata

from fastapi import APIRouter, HTTPException, Request, Response

from .document_rag import safe_uploaded_source
from .engine import Source
from .uploads import PRIVATE_HEADERS, UPLOAD_HEADER, UploadStore


LABELS = {
    "ph": ("pH", r"(?:soil\s+)?pH|ಪಿಎಚ್|ಪಿಹೆಚ್|ಪಿ\.?\s*ಎಚ್"),
    "ec": ("Electrical conductivity", r"electrical\s+conductivity(?:\s*\(\s*EC\s*\))?|E\.?C|ವಿದ್ಯುತ್\s+ವಾಹಕತೆ"),
    "organic_carbon": ("Organic carbon", r"organic\s+carbon(?:\s*\(\s*OC\s*\))?|O\.?C|ಸಾವಯವ\s+(?:ಇಂಗಾಲ|ಕಾರ್ಬನ್)"),
    "nitrogen": ("Nitrogen", r"(?:available\s+)?nitrogen(?:\s*\(\s*N\s*\))?|available\s+N|N(?=\s*[:=|])|(?:ಲಭ್ಯ\s+)?(?:ಸಾರಜನಕ|ನೈಟ್ರೋಜನ್)"),
    "phosphorus": ("Phosphorus", r"(?:available\s+)?phosphor(?:us|ous)(?:\s*\(\s*(?:P|P[2₂]O[5₅])\s*\))?|P[2₂]O[5₅]|available\s+P|P(?=\s*[:=|])|(?:ಲಭ್ಯ\s+)?(?:ರಂಜಕ|ಫಾಸ್ಫರಸ್)"),
    "potassium": ("Potassium", r"(?:available\s+)?(?:potassium|potash)(?:\s*\(\s*(?:K|K[2₂]O)\s*\))?|K[2₂]O|available\s+K|K(?=\s*[:=|])|(?:ಲಭ್ಯ\s+)?(?:ಪೊಟ್ಯಾಸಿಯಂ|ಪೊಟಾಶ್)"),
}
WORD = r"[\w\u0c80-\u0cff]"
LABEL = re.compile(
    rf"(?<!{WORD})(?:" + "|".join(f"(?P<{name}>{pattern})" for name, (_, pattern) in LABELS.items()) + rf")(?!{WORD})",
    re.I,
)
UNIT = (
    r"(?:[%％]|(?:per\s+cent|percent|ಶೇಕಡಾ)(?![\w\u0c80-\u0cff])|ppm\b|mg\s*/\s*kg\b|g\s*/\s*kg\b"
    r"|(?:kg|ಕೆಜಿ)\s*/\s*(?:ha|hectare|acre|ಹೆಕ್ಟೇರ್|ಎಕರೆ)(?![\w\u0c80-\u0cff])"
    r"|kg\s+(?:ha|acre)\s*(?:\^?[-−]1|⁻¹)(?!\w)"
    r"|(?:dS|mS|[μµu]S|mmho|mho)\s*/\s*(?:cm|m)(?!\w)"
    r"|(?:dS|mS|[μµu]S)\s+m\s*(?:\^?[-−]1|⁻¹)(?!\w))"
)
NUMBER = r"(?:\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:\.\d+)?|\.\d+)"
VALUE = re.compile(
    rf"^\s*(?:\.(?!\d)\s*)?(?:\(({UNIT})\)|\[({UNIT})\]|({UNIT}))?\s*(?:[:=|]\s*)?"
    rf"(?:(?:measured|recorded|result|value)(?:\s+(?:is|was))?|is|was|ಮೌಲ್ಯ)?\s*(?:[:=|]\s*)?"
    rf"(?P<value>{NUMBER})(?!\d|[.,]\d)(?:\s*(?P<unit>{UNIT}))?(?!{WORD})",
    re.I,
)
MULTIPLE = re.compile(rf"^\s*(?:[-−–—~±/,|]|to\b|through\b|and\b)?\s*{NUMBER}", re.I)
REFERENCE_HINT = re.compile(
    r"\b(?:reference|normal|optimal|ideal|target|recommended|desired|example|threshold|limit|standard|typical)"
    r"(?:\s+(?:soil|range|values?|level|for|of))*\s*[:=|(]?\s*$",
    re.I,
)
SECTION = re.compile(
    r"\b(?:(?P<reference>(?:reference|normal|optimal|target|recommended|expected|standard)\s+(?:ranges?|values?)|examples?)"
    r"|(?:measured\s+(?:soil\s+)?(?:values?|results?)|(?:soil\s+)?test\s+results?|sample\s+(?:values?|results?)|measurements))\s*:",
    re.I,
)


@dataclass(frozen=True)
class Reading:
    name: str
    value: str
    unit: str | None
    source: Source
    excerpt: str

    def response(self) -> dict:
        citation = self.source.citation()
        citation["excerpt"] = self.excerpt
        return {"name": self.name, "label": LABELS[self.name][0], "value": self.value, "unit": self.unit, "source": citation}


def _normal_unit(unit: str) -> str:
    normal = re.sub(r"\s+", "", unicodedata.normalize("NFKC", unit).casefold()).replace("−", "-").replace("^", "")
    return {"percent": "%", "ಶೇಕಡಾ": "%", "kgha-1": "kg/ha", "dsm-1": "ds/m"}.get(normal, normal)


def _numeric(value: str) -> Decimal:
    return Decimal(value.replace(",", ""))


def _readings(source: Source) -> tuple[list[Reading], set[str]]:
    readings = []
    ambiguous: set[str] = set()
    labels = list(LABEL.finditer(source.text))
    sections = list(SECTION.finditer(source.text))
    section_index = 0
    in_reference = False
    for index, label in enumerate(labels):
        name = label.lastgroup
        while section_index < len(sections) and sections[section_index].end() <= label.start():
            in_reference = bool(sections[section_index]["reference"])
            section_index += 1
        if in_reference or REFERENCE_HINT.search(source.text[max(0, label.start() - 70):label.start()]):
            continue

        end = labels[index + 1].start() if index + 1 < len(labels) else len(source.text)
        tail = source.text[label.end():end]
        matched = VALUE.match(tail)
        if matched is None:
            continue
        value = matched["value"]
        unit_before = next((unit for unit in matched.groups()[:3] if unit), None)
        unit_after = matched["unit"]
        unit = unit_after or unit_before
        if MULTIPLE.match(tail[matched.end():]) or (
            unit_before and unit_after and _normal_unit(unit_before) != _normal_unit(unit_after)
        ):
            ambiguous.add(name)
            continue
        if name == "ph" and (unit or _numeric(value) > 14):
            continue
        readings.append(Reading(name, value, unit, source, source.text[label.start():label.end() + matched.end()].strip()))
    return readings, ambiguous


def read_soil_card(sources: Sequence[Source]) -> dict:
    candidates: dict[str, list[Reading]] = {name: [] for name in LABELS}
    ambiguous = set()
    for source in sources:
        if not safe_uploaded_source(source):
            continue
        readings, unclear = _readings(source)
        ambiguous.update(unclear)
        for reading in readings:
            candidates[reading.name].append(reading)

    measurements = []
    missing = []
    for name, readings in candidates.items():
        values = {_numeric(reading.value) for reading in readings}
        units = {_normal_unit(reading.unit) for reading in readings if reading.unit}
        if len(values) > 1 or len(units) > 1:
            ambiguous.add(name)
        if name in ambiguous:
            continue
        if readings:
            measurement = next((reading for reading in readings if reading.unit), readings[0])
            measurements.append(measurement.response())
        else:
            missing.append(name)
    return {"measurements": measurements, "missing": missing, "ambiguous": [name for name in LABELS if name in ambiguous]}


def soil_card_router(store: UploadStore) -> APIRouter:
    router = APIRouter(prefix="/api/soil-cards")

    @router.get("/{document_id}")
    def soil_card(document_id: str, request: Request, response: Response):
        sources = store.sources(request.headers.get(UPLOAD_HEADER), document_id)
        if not sources:
            raise HTTPException(404, "This document was not found in your source library.", headers=PRIVATE_HEADERS)
        response.headers.update(PRIVATE_HEADERS)
        return {"document": {"id": document_id, "title": sources[0].title}, **read_soil_card(sources)}

    return router
