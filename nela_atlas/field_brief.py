"""Build a field checklist directly from the reviewed reference library."""

from collections.abc import Sequence
from typing import Literal

from fastapi import APIRouter, HTTPException
import httpx
from pydantic import BaseModel

from .engine import Source
from .grounding import source_claims
from .tools import CITIES, fetch_weather, weather_citation


TOPIC_SOURCE = {
    "paddy_water": "paddy-water",
    "ragi_soil": "ragi-drainage",
    "drip_check": "drip-irrigation",
    "soil_test": "soil-health",
    "compost_check": "farm-compost",
}


class BriefRequest(BaseModel):
    topic: Literal["paddy_water", "ragi_soil", "drip_check", "soil_test", "compost_check"]
    city: Literal["bengaluru", "mysuru", "mandya", "dharwad", "shivamogga"] | None = None
    language: Literal["en", "kn"] = "en"


def field_brief_router(sources: Sequence[Source], weather_enabled: bool, weather_client: httpx.Client) -> APIRouter:
    by_id = {source.id: source for source in sources}
    router = APIRouter()

    @router.post("/api/field-brief")
    def field_brief(request: BriefRequest):
        source_id = f"{TOPIC_SOURCE[request.topic]}-{request.language}"
        source = by_id.get(source_id)
        steps = [claim.evidence() for claim in source_claims(source)] if source else []
        if not steps:
            raise HTTPException(status_code=503, detail="The requested field brief is unavailable in this language.")

        citations = [source.citation()]
        weather = None
        weather_status = "not_requested"
        if request.city:
            weather_status = "unavailable"
            if weather_enabled:
                try:
                    weather = fetch_weather(CITIES[request.city], weather_client)
                    citations.append(weather_citation(weather))
                    weather_status = "available"
                except (httpx.HTTPError, ValueError, KeyError, TypeError):
                    weather = None

        return {
            "topic": request.topic,
            "language": request.language,
            "steps": steps,
            "weather": weather,
            "weather_status": weather_status,
            "sources": citations,
        }

    return router
