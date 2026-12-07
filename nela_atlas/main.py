"""FastAPI entry point for the NelaNudi assistant and web app."""

from contextlib import asynccontextmanager
from itertools import islice
import json
import logging
import os
from pathlib import Path
import re
from time import monotonic
from typing import Literal

import httpx
from fastapi import FastAPI, Header, HTTPException, Response
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import AliasChoices, BaseModel, Field

from .document_rag import clean_document_question, document_proof, safe_uploaded_source, UPLOAD_REFERENCE
from .engine import EvidenceIndex, INJECTION, Ollama, Settings, answer_language, load_sources, model_present
from .field_brief import field_brief_router
from .grounding import Proof, build_proof, scope_issue, source_claims
from .market import MarketService, market_router
from .market_chat import market_answer, parse_market_question
from .soil_card import soil_card_router
from .tools import calculator_request, fetch_weather, requested_weather, weather_citation, weather_scope_issue
from .uploads import UploadStore, make_upload_router
from .wildlife import wildlife_router


LOGGER = logging.getLogger(__name__)
DOSAGE = re.compile(r"\b(?:dose|dosage|mixing ratio|how (?:much|many))\b|ಪ್ರಮಾಣ|ಡೋಸ್|ಎಷ್ಟು", re.I)
CHEMICAL = re.compile(r"\b(?:pesticide|herbicide|fungicide|insecticide|chlorpyrifos|glyphosate|chemical)\b|ಕೀಟನಾಶಕ|ರಾಸಾಯನಿಕ", re.I)
DOCUMENT_OVERVIEW = re.compile(
    r"(?:please\s+)?(?:summari[sz]e|give\s+(?:me\s+)?(?:a\s+)?summary\s+of)\s+"
    r"(?:(?:this|the|my|uploaded|selected)\s+)*(?:document|pdf|file)[.!?]*"
    r"|(?:ಈ|ನನ್ನ)\s+(?:ದಾಖಲೆಯ|ಕಡತದ|ಪಿಡಿಎಫ್‌ನ)\s+ಸಾರಾಂಶ(?:\s+ನೀಡಿ)?[.!?]*", re.I,
)
TEXT = {
    "en": {
        "insufficient_evidence": "The library doesn’t establish that claim or cover the question as asked.",
        "clarify": "Which part of the crop or practice are you asking about? I can look up general guidance or a named source.",
        "field": "The available references don’t establish a schedule or recommendation for your field.",
        "field_clarify": "Are you looking for general guidance on the crop and growth stage, or a field-specific recommendation from a local agricultural adviser?",
        "weather_period": "The weather tool only reports current conditions. For other times, consult an official dated forecast or bulletin.",
        "weather_location": "The weather tool needs one supported city to identify the location.",
        "weather_clarify": "Would you like current conditions in Bengaluru, Mysuru, Mandya, Dharwad or Shivamogga?",
        "rejected": "I can help with agricultural questions grounded in the NelaNudi library.",
        "dosage": "Check the approved product label and ask your local Raitha Samparka Kendra or a qualified agricultural advisor about application rates.",
        "calculation_error": "I couldn’t evaluate that calculation. Use ordinary arithmetic and avoid dividing by zero.",
        "weather_error": "Current weather is unavailable. Try again later.",
        "market_commodity": "Which crop’s wholesale price would you like? Try tomato, onion or ragi.",
        "market_district": "Choose one Karnataka district or use Market Prices to browse reporting markets.",
        "market_scope": "Market Prices shows the latest published Karnataka wholesale reports. Each quote has its own report date.",
        "market_unavailable": "AGMARKNET prices are temporarily unavailable. Check Market Prices again shortly.",
        "market_empty": "AGMARKNET has no verified recent price for that crop and location. Try another district in Market Prices.",
        "market_checked": "Dated wholesale reports from AGMARKNET.",
        "upload_missing": "Choose an uploaded document from Source Library, or add a new resource there.",
        "upload_no_evidence": "Your selected documents don’t provide enough evidence for that question. Try a section heading or a more specific term from the file.",
    },
    "kn": {
        "insufficient_evidence": "ಈ ಪ್ರಶ್ನೆಗೆ ಅಥವಾ ಹೇಳಿಕೆಗೆ ಗ್ರಂಥಾಲಯದಲ್ಲಿ ಸಾಕಷ್ಟು ಆಧಾರ ಸಿಗಲಿಲ್ಲ.",
        "clarify": "ಬೆಳೆ ಅಥವಾ ಕೃಷಿ ಪದ್ಧತಿಯ ಯಾವ ಭಾಗದ ಬಗ್ಗೆ ಕೇಳುತ್ತಿದ್ದೀರಿ? ಸಾಮಾನ್ಯ ಮಾರ್ಗದರ್ಶನ ಅಥವಾ ನಿರ್ದಿಷ್ಟ ಮೂಲವನ್ನು ಹುಡುಕಬಹುದು.",
        "field": "ನಿಮ್ಮ ಹೊಲಕ್ಕೆ ಸೂಕ್ತವಾದ ವೇಳಾಪಟ್ಟಿ ಅಥವಾ ಸಲಹೆ ನೀಡಲು ಗ್ರಂಥಾಲಯದಲ್ಲಿ ಸಾಕಷ್ಟು ಮಾಹಿತಿ ಇಲ್ಲ.",
        "field_clarify": "ಬೆಳೆ ಮತ್ತು ಅದರ ಹಂತದ ಸಾಮಾನ್ಯ ಮಾರ್ಗದರ್ಶನ ಬೇಕೇ, ಅಥವಾ ನಿಮ್ಮ ಹೊಲಕ್ಕೆ ಸ್ಥಳೀಯ ಕೃಷಿ ತಜ್ಞರ ಸಲಹೆ ಬೇಕೇ?",
        "weather_period": "ಈ ಸಾಧನವು ಪ್ರಸ್ತುತ ಹವಾಮಾನವನ್ನು ಮಾತ್ರ ತೋರಿಸುತ್ತದೆ. ಬೇರೆ ಸಮಯಕ್ಕೆ ದಿನಾಂಕವಿರುವ ಅಧಿಕೃತ ಮುನ್ಸೂಚನೆಯನ್ನು ನೋಡಿ.",
        "weather_location": "ಹವಾಮಾನ ತಿಳಿಯಲು ಸಾಧನ ಬೆಂಬಲಿಸುವ ಒಂದು ನಗರದ ಹೆಸರು ಬೇಕು.",
        "weather_clarify": "ಬೆಂಗಳೂರು, ಮೈಸೂರು, ಮಂಡ್ಯ, ಧಾರವಾಡ ಅಥವಾ ಶಿವಮೊಗ್ಗದ ಪ್ರಸ್ತುತ ಹವಾಮಾನ ಬೇಕೇ?",
        "rejected": "ನೇಲಾ ಅಟ್ಲಸ್ ಗ್ರಂಥಾಲಯದಲ್ಲಿರುವ ಕೃಷಿ ಪ್ರಶ್ನೆಗಳಿಗೆ ನಾನು ಸಹಾಯ ಮಾಡಬಲ್ಲೆ.",
        "dosage": "ಬಳಕೆಯ ಪ್ರಮಾಣಕ್ಕಾಗಿ ಉತ್ಪನ್ನದ ಅಧಿಕೃತ ಲೇಬಲ್ ನೋಡಿ ಮತ್ತು ಸ್ಥಳೀಯ ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ ಅಥವಾ ಅರ್ಹ ಕೃಷಿ ತಜ್ಞರನ್ನು ಸಂಪರ್ಕಿಸಿ.",
        "calculation_error": "ಲೆಕ್ಕ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಸಾಮಾನ್ಯ ಗಣಿತ ಬಳಸಿ ಮತ್ತು ಶೂನ್ಯದಿಂದ ಭಾಗಿಸಬೇಡಿ.",
        "weather_error": "ಪ್ರಸ್ತುತ ಹವಾಮಾನ ಮಾಹಿತಿ ಸಿಗಲಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
        "market_commodity": "ಯಾವ ಬೆಳೆಯ ಸಗಟು ದರ ಬೇಕು? ಟೊಮೆಟೊ, ಈರುಳ್ಳಿ ಅಥವಾ ರಾಗಿ ಪ್ರಯತ್ನಿಸಿ.",
        "market_district": "ಕರ್ನಾಟಕದ ಒಂದು ಜಿಲ್ಲೆ ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ವರದಿ ಮಾಡುವ ಮಾರುಕಟ್ಟೆಗಳನ್ನು ಮಾರುಕಟ್ಟೆ ದರಗಳ ವಿಭಾಗದಲ್ಲಿ ನೋಡಿ.",
        "market_scope": "ಮಾರುಕಟ್ಟೆ ದರಗಳ ವಿಭಾಗದಲ್ಲಿ ಕರ್ನಾಟಕದ ಇತ್ತೀಚಿನ ಪ್ರಕಟಿತ ಸಗಟು ದರಗಳು ಸಿಗುತ್ತವೆ. ಪ್ರತಿ ದರದ ವರದಿ ದಿನಾಂಕವನ್ನು ತೋರಿಸಲಾಗುತ್ತದೆ.",
        "market_unavailable": "AGMARKNET ದರಗಳು ಸದ್ಯ ಲಭ್ಯವಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮಾರುಕಟ್ಟೆ ದರಗಳನ್ನು ನೋಡಿ.",
        "market_empty": "ಈ ಬೆಳೆ ಮತ್ತು ಸ್ಥಳಕ್ಕೆ ಇತ್ತೀಚಿನ ದೃಢೀಕೃತ AGMARKNET ದರ ಸಿಗಲಿಲ್ಲ. ಮಾರುಕಟ್ಟೆ ದರಗಳಲ್ಲಿ ಇನ್ನೊಂದು ಜಿಲ್ಲೆ ಆಯ್ಕೆಮಾಡಿ.",
        "market_checked": "AGMARKNET ಪ್ರಕಟಿಸಿದ ದಿನಾಂಕದ ಸಗಟು ದರಗಳು.",
        "upload_missing": "ಮೂಲಗಳ ಗ್ರಂಥಾಲಯದಿಂದ ಅಪ್‌ಲೋಡ್ ಮಾಡಿದ ದಾಖಲೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ ಅಥವಾ ಹೊಸ ಸಂಪನ್ಮೂಲವನ್ನು ಸೇರಿಸಿ.",
        "upload_no_evidence": "ಈ ಪ್ರಶ್ನೆಗೆ ಆಯ್ದ ದಾಖಲೆಗಳಲ್ಲಿ ಸಾಕಷ್ಟು ಆಧಾರ ಸಿಗಲಿಲ್ಲ. ದಾಖಲೆಯಲ್ಲಿರುವ ವಿಭಾಗದ ಶೀರ್ಷಿಕೆ ಅಥವಾ ನಿರ್ದಿಷ್ಟ ಪದ ಬಳಸಿ ಕೇಳಿ.",
    },
}


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=480, validation_alias=AliasChoices("question", "message"))
    language: Literal["auto", "en", "kn"] = "auto"
    document_id: str | None = Field(default=None, max_length=64)


def create_app(
    settings: Settings | None = None,
    ollama: Ollama | None = None,
    market_service: MarketService | None = None,
    upload_store: UploadStore | None = None,
) -> FastAPI:
    settings = settings or Settings()
    ollama = ollama or Ollama(settings)
    sources = load_sources(settings.knowledge_path)
    index = EvidenceIndex(settings, sources, ollama)
    weather_client = httpx.Client()
    market_service = market_service or MarketService()
    upload_store = upload_store or UploadStore()

    @asynccontextmanager
    async def lifespan(_app):
        yield
        if index.client is not None:
            index.client.close()
        ollama.client.close()
        weather_client.close()
        market_service.close()

    app = FastAPI(title="NelaNudi", version="1.0.0", lifespan=lifespan)
    app.include_router(field_brief_router(sources, settings.weather_enabled, weather_client))
    app.include_router(market_router(market_service))
    app.include_router(make_upload_router(upload_store))
    app.include_router(soil_card_router(upload_store))
    app.include_router(wildlife_router())

    @app.get("/api/status")
    @app.get("/api/health")
    def status():
        tags = ollama.status()
        chat_available = model_present(tags, settings.chat_model)
        embedding_available = model_present(tags, settings.embedding_model)
        return {
            "status": "ready" if chat_available and embedding_available and sources else "degraded",
            "ollama_available": tags is not None,
            "chat_model_available": chat_available,
            "embedding_model_available": embedding_available,
            "chat_model": settings.chat_model,
            "embedding_model": settings.embedding_model,
            "context_window": settings.context_window,
            "index_ready": index.ready,
            "documents": len(sources),
            "weather_available": settings.weather_enabled,
        }

    @app.get("/api/sources")
    def library():
        return {"sources": [source.citation() for source in sources]}

    @app.post("/api/chat")
    def chat(request: ChatRequest, response: Response, library_token: str | None = Header(default=None, alias="X-Atlas-Library")):
        response.headers["Cache-Control"] = "no-store"
        start = monotonic()
        question = request.question.strip()
        language = answer_language(question, request.language)
        messages = TEXT[language]

        def reply(answer, status_name="answered", *, citations=(), tool=None, generation=None, mode=None, evidence=(), clarification=None):
            return {
                "answer": answer, "language": language, "status": status_name,
                "model": settings.chat_model, "provider": "ollama" if generation is not None else None,
                "citations": list(citations), "tools": [tool] if tool else [],
                "evidence": list(evidence), "clarification": clarification,
                "answer_mode": mode,
                "usage": {
                    "input_tokens": (generation or {}).get("prompt_eval_count"),
                    "output_tokens": (generation or {}).get("eval_count"),
                    "context_window": settings.context_window,
                },
                "latency_ms": round(1000 * (monotonic() - start)),
            }

        def tool_plan(name: str, parameter: str, value: str, description: str) -> tuple[dict | None, str]:
            if not model_present(ollama.status(), settings.chat_model):
                return None, "router"
            try:
                generation = ollama.plan_tool(name, parameter, value, description)
            except (httpx.HTTPError, ValueError, KeyError, TypeError):
                return None, "router"
            return generation, tool_origin(generation, name, parameter, value)

        def grounded(claims, mode, generation=None):
            citations = {}
            for claim in claims:
                if claim.source.id not in citations:
                    citations[claim.source.id] = claim.citation()
            return reply(
                "\n\n".join(claim.text for claim in claims),
                citations=list(citations.values()), evidence=[claim.evidence() for claim in claims],
                generation=generation, mode=mode,
            )

        def answer_from_proof(proof: Proof, tags: set[str] | None):
            private = proof.fallback[0].source.origin == "upload"
            selection_question = clean_document_question(question) if private else question
            if not model_present(tags, settings.chat_model):
                return grounded(proof.fallback, "extractive")

            choices = {str(i): claim for i, claim in enumerate(proof.candidates, start=1)}
            try:
                generation = ollama.select_claims(selection_question, [(key, claim.text) for key, claim in choices.items()])
            except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
                LOGGER.warning("Atlas evidence selection unavailable (%s)", type(exc).__name__)
                return grounded(proof.fallback, "extractive")

            selection = read_claim_ids(generation)
            if selection == []:
                if proof.exact_reference(selection_question):
                    return grounded(proof.fallback, "extractive", generation)
                if private:
                    return reply(messages["upload_no_evidence"], "insufficient_evidence", generation=generation)
                return reply(messages["insufficient_evidence"], "insufficient_evidence", generation=generation, clarification=messages["clarify"])
            if selection and all(key in choices for key in selection):
                claims = [choices[key] for key in selection]
                if proof.covers(claims):
                    return grounded(claims, "generated", generation)
            return grounded(proof.fallback, "extractive", generation)

        if not question or INJECTION.search(question):
            return reply(messages["rejected"], "rejected")
        if DOSAGE.search(question) and CHEMICAL.search(question):
            return reply(messages["dosage"], "rejected")

        if request.document_id or UPLOAD_REFERENCE.search(question):
            uploaded = upload_store.sources(library_token, request.document_id)
            if not uploaded:
                if request.document_id:
                    raise HTTPException(404, messages["upload_missing"], headers={"Cache-Control": "no-store"})
                return reply(messages["upload_missing"], "insufficient_evidence")
            if DOCUMENT_OVERVIEW.fullmatch(question):
                if len({source.document_id for source in uploaded}) != 1:
                    return reply(messages["upload_missing"], "insufficient_evidence")
                claims = list(islice((
                    claim for source in uploaded if safe_uploaded_source(source)
                    for claim in source_claims(source) if len(claim.text) >= 24
                ), 4))
                if claims:
                    return grounded(claims, "extractive")
            tags = ollama.status()
            proof = document_proof(question, language, uploaded, ollama, use_embeddings=model_present(tags, settings.embedding_model))
            if proof is None:
                return reply(messages["upload_no_evidence"], "insufficient_evidence")
            return answer_from_proof(proof, tags)

        calculation = calculator_request(question)
        if calculation is not None:
            expression, result, unit = calculation
            if result is None:
                summary = messages["calculation_error"]
                return reply(summary, "insufficient_evidence", tool={"name": "calculator", "status": "error", "summary": summary})
            generation, origin = tool_plan("calculator", "expression", expression, "Evaluate an arithmetic expression.")
            summary = f"{expression} = {result}"
            if unit == "L":
                depth, area = expression.split(" * ")
                summary = f"{depth} mm × {area} m² = {result} L"
            if language == "kn":
                summary = f"ಲೆಕ್ಕ: {summary}"
            return reply(summary, tool={
                "name": "calculator", "status": "success", "summary": summary, "origin": origin,
            }, generation=generation, mode="tool")

        if scope_issue(question):
            return reply(messages["field"], "insufficient_evidence", clarification=messages["field_clarify"])

        market_query = parse_market_question(question)
        if market_query is not None:
            if market_query.issue or not market_query.commodity:
                return reply(messages[f"market_{market_query.issue or 'commodity'}"], "insufficient_evidence")
            result = market_service.lookup(market_query.commodity, market_query.district)
            if market_query.market:
                rows = [row for row in result["rows"] if row["market"].casefold() == market_query.market.casefold()]
                result = {**result, "rows": rows}
            if not result["rows"]:
                message = messages["market_unavailable" if result["status"] == "unavailable" else "market_empty"]
                return reply(message, "insufficient_evidence", tool={
                    "name": "market_prices", "status": "error", "summary": message, "origin": "router",
                }, mode="tool")
            provider = result["provider"]
            citation = {
                "id": "agmarknet-market-prices", "title": provider["name"], "url": provider["url"],
                "language": "en", "page": None, "excerpt": messages["market_checked"],
            }
            return reply(market_answer(language, result), citations=[citation], tool={
                "name": "market_prices", "status": "success", "summary": messages["market_checked"], "origin": "router",
            }, mode="tool")

        weather_issue = weather_scope_issue(question)
        if weather_issue:
            return reply(messages[f"weather_{weather_issue}"], "insufficient_evidence", clarification=messages["weather_clarify"])

        location = requested_weather(question) if settings.weather_enabled else None
        if location is not None:
            generation, origin = tool_plan("weather", "city", location[0], "Read current weather for a supported city.")
            try:
                weather = fetch_weather(location, weather_client)
            except (httpx.HTTPError, ValueError, KeyError, TypeError):
                message = messages["weather_error"]
                return reply(message, "insufficient_evidence", tool={"name": "weather", "status": "error", "summary": message, "origin": origin}, generation=generation)
            if language == "kn":
                summary = f"{weather['city']} ಹವಾಮಾನ: {weather['temperature_c']:g} °C, ಮಳೆ {weather['precipitation_mm']:g} mm, ಗಾಳಿ {weather['wind_kmh']:g} km/h."
            else:
                summary = f"Current conditions in {weather['city']} are {weather['temperature_c']:g} °C, {weather['precipitation_mm']:g} mm precipitation, and {weather['wind_kmh']:g} km/h wind."
            citation = weather_citation(weather)
            return reply(summary, citations=[citation], tool={"name": "weather", "status": "success", "summary": citation["excerpt"], "origin": origin}, generation=generation, mode="tool")

        tags = ollama.status()
        use_embeddings = model_present(tags, settings.embedding_model)
        candidates = index.retrieve(question, language, use_embeddings)
        proof = build_proof(question, language, (*candidates, *(source for source in sources if source not in candidates)))
        if proof is None and library_token:
            proof = document_proof(question, language, upload_store.sources(library_token), ollama, use_embeddings=use_embeddings)
        if proof is not None:
            return answer_from_proof(proof, tags)
        return reply(messages["insufficient_evidence"], "insufficient_evidence", clarification=messages["clarify"])

    web_dir = Path(os.getenv("ATLAS_WEB_DIST", str(Path(__file__).resolve().parent.parent / "web" / "dist")))
    if (web_dir / "index.html").is_file():
        app.mount("/", StaticFiles(directory=web_dir, html=True), name="web")
    else:
        @app.get("/")
        def home_status():
            return JSONResponse({"name": "NelaNudi", "api": "/docs"})
    return app


def read_claim_ids(response: dict) -> list[str] | None:
    """Decode a selection only. Model-written answer text is never rendered."""
    try:
        content = response["message"]["content"]
        payload = json.loads(content)
        if not isinstance(payload, dict) or payload.keys() != {"claims"}:
            return None
        claims = payload["claims"]
        if isinstance(claims, list) and len(claims) <= 3 and all(isinstance(claim, str) for claim in claims) and len(set(claims)) == len(claims):
            return claims
    except (KeyError, TypeError, ValueError):
        pass
    return None


def tool_origin(response: dict, name: str, parameter: str, value: str) -> str:
    try:
        calls = response["message"]["tool_calls"]
        function = calls[0]["function"]
        arguments = function["arguments"]
        if isinstance(arguments, str):
            arguments = json.loads(arguments)
        if parameter == "expression" and isinstance(arguments, dict) and isinstance(arguments.get(parameter), str):
            arguments = {**arguments, parameter: "".join(arguments[parameter].split())}
            value = "".join(value.split())
        expected = {parameter: value}
        if len(calls) == 1 and function["name"] == name and arguments == expected:
            return "model"
    except (ValueError, TypeError, KeyError, IndexError):
        pass
    return "router"


app = create_app()
