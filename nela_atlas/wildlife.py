"""Prepare wildlife sightings for the Karnataka Forest Department."""

from datetime import UTC, datetime
from typing import Annotated, Literal
from urllib.parse import quote
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Response
from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, StringConstraints, model_validator


CONTACT = {
    "agency": "Karnataka Forest Department",
    "phone": "1926",
    "emergency_phone": "112",
    "source_url": "https://aranya.gov.in/aranyacms/English/Home.aspx",
    "portal_url": "https://kfd1926helpline.in/",
    "whatsapp_url": "https://wa.me/916363308040",
}
ANIMALS = {"elephant": "Elephant", "leopard": "Leopard", "cheetah": "Cheetah", "bear": "Bear", "unknown": "Uncertain"}
INDIA = ZoneInfo("Asia/Kolkata")
NO_STORE = {"Cache-Control": "no-store"}


class WildlifeReport(BaseModel):
    model_config = ConfigDict(extra="forbid")

    species: Literal["elephant", "leopard", "cheetah", "bear", "unknown"]
    landmark: Annotated[str, StringConstraints(strip_whitespace=True, max_length=200)] = ""
    notes: Annotated[str, StringConstraints(strip_whitespace=True, max_length=600)] = ""
    latitude: float | None = Field(default=None, ge=-90, le=90, allow_inf_nan=False)
    longitude: float | None = Field(default=None, ge=-180, le=180, allow_inf_nan=False)
    accuracy_m: float | None = Field(default=None, ge=0, le=100000, allow_inf_nan=False)
    observed_at: AwareDatetime | None = None

    @model_validator(mode="after")
    def validate_location(self):
        coordinates = self.latitude is not None and self.longitude is not None
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("Provide both latitude and longitude for a GPS location.")
        if not coordinates and (not self.landmark or self.accuracy_m is not None):
            raise ValueError("Share a GPS location or enter a nearby landmark.")
        return self

    def summary(self) -> str:
        lines = ["Wildlife sighting report", f"Reported animal — {ANIMALS[self.species]}"]
        if self.observed_at:
            lines.append(f"Reported observation time — {self.observed_at.astimezone(INDIA):%d %b %Y, %H:%M IST}")
        else:
            lines.append(f"Report prepared — {datetime.now(UTC).astimezone(INDIA):%d %b %Y, %H:%M IST}")
        if self.landmark:
            lines.append(f"Nearby landmark — {self.landmark}")
        if self.latitude is not None and self.longitude is not None:
            lines.append(f"Reported GPS — {self.latitude:.6f}, {self.longitude:.6f}")
            lines.append(f"Map pin — https://www.google.com/maps?q={self.latitude:.6f},{self.longitude:.6f}")
            if self.accuracy_m is not None:
                lines.append(f"Device location accuracy — about {round(self.accuracy_m)} m")
        if self.notes:
            lines.extend(("", self.notes))
        return "\n".join(lines)


def wildlife_router() -> APIRouter:
    router = APIRouter(prefix="/api/wildlife")

    @router.get("/contact")
    def contact():
        return CONTACT

    @router.post("/report")
    def report(payload: WildlifeReport, response: Response):
        response.headers.update(NO_STORE)
        summary = payload.summary()
        return {
            **CONTACT, "status": "draft", "summary": summary,
            "whatsapp_url": f"{CONTACT['whatsapp_url']}?text={quote(summary, safe='')}",
        }

    return router
