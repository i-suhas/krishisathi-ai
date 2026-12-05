"""FastAPI entry point for the Nela Atlas assistant and web app."""

from contextlib import asynccontextmanager
import json
import logging
import os
from pathlib import Path
import re
from time import monotonic
from typing import Literal

import httpx
from fastapi import FastAPI
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import AliasChoices, BaseModel, Field

from .engine import (
    EvidenceIndex, INJECTION, LANGUAGE_PATTERN, Ollama, Settings,
    answer_language, lexical_relevance, load_sources, model_present, terms,
)
from .tools import calculator_request, fetch_weather, requested_weather


LOGGER = logging.getLogger(__name__)
DOSAGE = re.compile(r"\b(?:dose|dosage|mixing ratio|how (?:much|many))\b|ಪ್ರಮಾಣ|ಡೋಸ್|ಎಷ್ಟು", re.I)
CHEMICAL = re.compile(r"\b(?:pesticide|herbicide|fungicide|insecticide|chlorpyrifos|glyphosate|chemical)\b|ಕೀಟನಾಶಕ|ರಾಸಾಯನಿಕ", re.I)
TEXT = {
    "en": {
        "insufficient_evidence": "I couldn’t find enough evidence in the library to answer that question. Try naming the crop or practice you want to learn about.",
        "model_unavailable": "The local language model is unavailable. Any matching library excerpts are shown below.",
        "rejected": "I can help with agricultural questions grounded in the Nela Atlas library.",
        "dosage": "Check the approved product label and ask your local Raitha Samparka Kendra or a qualified agricultural advisor about application rates.",
        "calculation_error": "I couldn’t evaluate that calculation. Use ordinary arithmetic and avoid dividing by zero.",
        "weather_error": "Current weather is unavailable. Try again later.",
    },
    "kn": {
        "insufficient_evidence": "ಈ ಪ್ರಶ್ನೆಗೆ ಉತ್ತರಿಸಲು ಗ್ರಂಥಾಲಯದಲ್ಲಿ ಸಾಕಷ್ಟು ಮಾಹಿತಿ ಸಿಗಲಿಲ್ಲ. ಬೆಳೆ ಅಥವಾ ಕೃಷಿ ಪದ್ಧತಿಯ ಹೆಸರನ್ನು ತಿಳಿಸಿ.",
        "model_unavailable": "ಸ್ಥಳೀಯ ಭಾಷಾ ಮಾದರಿ ಈಗ ಲಭ್ಯವಿಲ್ಲ. ಸಂಬಂಧಿತ ಗ್ರಂಥಾಲಯದ ಮೂಲಗಳನ್ನು ಕೆಳಗೆ ನೀಡಲಾಗಿದೆ.",
        "rejected": "ನೇಲಾ ಅಟ್ಲಸ್ ಗ್ರಂಥಾಲಯದಲ್ಲಿರುವ ಕೃಷಿ ಪ್ರಶ್ನೆಗಳಿಗೆ ನಾನು ಸಹಾಯ ಮಾಡಬಲ್ಲೆ.",
        "dosage": "ಬಳಕೆಯ ಪ್ರಮಾಣಕ್ಕಾಗಿ ಉತ್ಪನ್ನದ ಅಧಿಕೃತ ಲೇಬಲ್ ನೋಡಿ ಮತ್ತು ಸ್ಥಳೀಯ ರೈತ ಸಂಪರ್ಕ ಕೇಂದ್ರ ಅಥವಾ ಅರ್ಹ ಕೃಷಿ ತಜ್ಞರನ್ನು ಸಂಪರ್ಕಿಸಿ.",
        "calculation_error": "ಲೆಕ್ಕ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ಸಾಮಾನ್ಯ ಗಣಿತ ಬಳಸಿ ಮತ್ತು ಶೂನ್ಯದಿಂದ ಭಾಗಿಸಬೇಡಿ.",
        "weather_error": "ಪ್ರಸ್ತುತ ಹವಾಮಾನ ಮಾಹಿತಿ ಸಿಗಲಿಲ್ಲ. ಸ್ವಲ್ಪ ಸಮಯದ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    },
}


class ChatRequest(BaseModel):
    question: str = Field(min_length=1, max_length=480, validation_alias=AliasChoices("question", "message"))
    language: Literal["auto", "en", "kn"] = "auto"


def create_app(settings: Settings | None = None, ollama: Ollama | None = None) -> FastAPI:
    settings = settings or Settings()
    ollama = ollama or Ollama(settings)
    sources = load_sources(settings.knowledge_path)
    index = EvidenceIndex(settings, sources, ollama)
    weather_client = httpx.Client()
    @asynccontextmanager
    async def lifespan(_app):
        yield
        if index.client is not None:
            index.client.close()
        ollama.client.close()
        weather_client.close()

    app = FastAPI(title="Nela Atlas", version="1.0.0", lifespan=lifespan)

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
    def chat(request: ChatRequest):
        start = monotonic()
        question = request.question.strip()
        language = answer_language(question, request.language)
        messages = TEXT[language]

        def reply(answer, status_name="answered", *, citations=(), tool=None, generation=None, mode=None):
            return {
                "answer": answer, "language": language, "status": status_name,
                "model": settings.chat_model, "provider": "ollama" if generation is not None else None,
                "citations": list(citations), "tools": [tool] if tool else [],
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

        if not question or INJECTION.search(question):
            return reply(messages["rejected"], "rejected")
        if DOSAGE.search(question) and CHEMICAL.search(question):
            return reply(messages["dosage"], "rejected")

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
            citation = {
                "id": "open-meteo", "title": "Open-Meteo", "url": "https://open-meteo.com/", "language": "en",
                "excerpt": f"Current weather for {weather['city']} at {weather['time']} IST.", "page": None,
            }
            return reply(summary, citations=[citation], tool={"name": "weather", "status": "success", "summary": citation["excerpt"], "origin": origin}, generation=generation, mode="tool")

        tags = ollama.status()
        candidates = index.retrieve(question, language, model_present(tags, settings.embedding_model))
        if not candidates:
            return reply(messages["insufficient_evidence"], "insufficient_evidence")
        if not model_present(tags, settings.chat_model):
            return reply(messages["model_unavailable"], "model_unavailable", citations=[source.citation() for source in candidates])

        query_terms = terms(question)
        fallback = next((
            source for source in candidates
            if source.language == language and lexical_relevance(query_terms, source) >= 0.3
        ), None)
        generation = None
        try:
            generation = ollama.generate(question, language, candidates)
        except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
            LOGGER.warning("Atlas generation unavailable (%s)", type(exc).__name__)
            if fallback is not None:
                return reply(fallback.text[:650], citations=[fallback.citation()], mode="extractive")
            return reply(messages["model_unavailable"], "model_unavailable", citations=[source.citation() for source in candidates])

        answer, cited_ids = read_answer(generation)
        if answer is None and fallback is not None:
            return reply(fallback.text[:650], citations=[fallback.citation()], generation=generation, mode="extractive")
        if not answer:
            return reply(messages["insufficient_evidence"], "insufficient_evidence", generation=generation)
        selected = [source for source in candidates if source.id in cited_ids]
        if not selected or len(selected) != len(cited_ids) or (language == "kn" and not LANGUAGE_PATTERN.search(answer)):
            if fallback is None:
                return reply(messages["insufficient_evidence"], "insufficient_evidence", generation=generation)
            return reply(fallback.text[:650], citations=[fallback.citation()], generation=generation, mode="extractive")
        return reply(answer[:1400], citations=[source.citation() for source in selected], generation=generation, mode="generated")

    web_dir = Path(os.getenv("ATLAS_WEB_DIST", str(Path(__file__).resolve().parent.parent / "web" / "dist")))
    if (web_dir / "index.html").is_file():
        app.mount("/", StaticFiles(directory=web_dir, html=True), name="web")
    else:
        @app.get("/")
        def home_status():
            return JSONResponse({"name": "Nela Atlas", "api": "/docs"})
    return app


def read_answer(response: dict) -> tuple[str | None, set[str]]:
    try:
        content = response["message"]["content"]
        payload = json.loads(content)
        answer = payload["answer"]
        citations = payload["citations"]
        if not isinstance(answer, str) or not isinstance(citations, list):
            return None, set()
        if not all(isinstance(citation, str) for citation in citations):
            return None, set()
        answer = answer.strip()
        boundaries = list(re.finditer(r"[.!?।](?=\s|$)", answer))
        if boundaries:
            answer = answer[:boundaries[-1].end()]
        return answer, set(citations)
    except (KeyError, TypeError, ValueError):
        return None, set()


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
