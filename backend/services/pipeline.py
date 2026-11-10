"""
KrishiSathi AI — Service Singleton Layer

Provides @st.cache_resource-wrapped factory functions that ensure
each heavy resource (embedding model, vector DB, LLM client, translator,
safety checker, LangGraph) is loaded exactly once per Streamlit session.

Usage in Streamlit pages:
    from backend.services.pipeline import (
        get_retriever,
        get_llm,
        get_qa_graph,
        get_translator,
        get_safety_checker,
        get_market_loader,
    )

The functions use st.cache_resource so that model weights survive
across Streamlit reruns without being reloaded.
"""

from __future__ import annotations

import logging

import streamlit as st

from config.settings import settings

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Retriever singleton
# ---------------------------------------------------------------------------

@st.cache_resource(show_spinner="Loading knowledge base...")
def get_retriever():
    """Return a cached Retriever (embedding model + ChromaDB)."""
    from backend.rag.embeddings import EmbeddingEngine
    from backend.rag.vector_store import VectorStore
    from backend.rag.retrieval import Retriever

    logger.info("Initializing EmbeddingEngine: %s", settings.embedding_model)
    engine = EmbeddingEngine(
        model_name=settings.embedding_model,
    )

    logger.info("Connecting to ChromaDB at: %s", settings.vector_db_dir)
    store = VectorStore(
        persist_directory=str(settings.vector_db_dir),
        collection_name=settings.collection_name,
    )

    return Retriever(embedding_engine=engine, vector_store=store)


# ---------------------------------------------------------------------------
# Ollama LLM singleton
# ---------------------------------------------------------------------------

@st.cache_resource(show_spinner="Connecting to Ollama...")
def get_llm():
    """Return a cached OllamaClient."""
    from backend.llm.ollama_client import OllamaClient

    logger.info(
        "Initializing OllamaClient: %s @ %s",
        settings.ollama_model,
        settings.ollama_base_url,
    )
    return OllamaClient()


# ---------------------------------------------------------------------------
# Safety checker singleton
# ---------------------------------------------------------------------------

@st.cache_resource(show_spinner=False)
def get_safety_checker():
    """Return a cached SafetyChecker."""
    from backend.safety.checker import SafetyChecker

    return SafetyChecker()


# ---------------------------------------------------------------------------
# Translator singleton
# ---------------------------------------------------------------------------

@st.cache_resource(show_spinner="Preparing translation engine...")
def get_translator():
    """Return a cached Translator (lazy-loads model on first translate call)."""
    from backend.translation.translator import Translator

    logger.info(
        "Initializing Translator: enabled=%s model=%s",
        settings.translation_enabled,
        settings.translation_model,
    )
    return Translator(
        model_name=settings.translation_model,
        device=settings.translation_device,
        hf_token=settings.huggingface_token,
        enabled=settings.translation_enabled,
    )


# ---------------------------------------------------------------------------
# QA graph singleton
# ---------------------------------------------------------------------------

@st.cache_resource(show_spinner="Compiling QA pipeline...")
def get_qa_graph():
    """
    Return a compiled LangGraph QA graph using all cached singletons.
    This is the primary entry point for the AI Assistant page.
    """
    from backend.graph.workflow import create_qa_graph

    logger.info("Compiling QA graph...")
    return create_qa_graph(
        retriever=get_retriever(),
        llm=get_llm(),
        safety_checker=get_safety_checker(),
        translator=get_translator(),
    )


# ---------------------------------------------------------------------------
# Market data loader singleton
# ---------------------------------------------------------------------------

@st.cache_resource(show_spinner=False)
def get_market_loader():
    """Return a cached MarketDataLoader."""
    from backend.market.data import MarketDataLoader

    return MarketDataLoader()


# ---------------------------------------------------------------------------
# Convenience function: run the full QA pipeline
# ---------------------------------------------------------------------------

def run_qa(question: str) -> dict:
    """
    Run the full QA pipeline for a user question.

    Returns the final QAState dict with keys:
        final_answer, sources, status, translation_status,
        translation_message, response_language, question_safety_flagged, etc.
    """
    graph = get_qa_graph()

    try:
        result = graph.invoke({"question": question})
        return result
    except Exception as exc:
        logger.error("QA pipeline error: %s", exc, exc_info=True)
        return {
            "final_answer": (
                "An error occurred while processing your question. "
                "Please ensure Ollama is running and try again."
            ),
            "sources": [],
            "status": "error",
            "error_message": str(exc),
        }


# ---------------------------------------------------------------------------
# Ollama health check
# ---------------------------------------------------------------------------

def check_ollama_health() -> dict:
    """
    Check if Ollama is reachable and the configured model is available.
    Returns {"available": bool, "models": list, "message": str}.
    """
    import requests

    try:
        response = requests.get(
            f"{settings.ollama_base_url}/api/tags",
            timeout=5,
        )
        if not response.ok:
            return {
                "available": False,
                "models": [],
                "message": f"Ollama returned HTTP {response.status_code}",
            }

        data = response.json()
        models = [m.get("name", "") for m in data.get("models", [])]
        model_ok = settings.ollama_model in models

        return {
            "available": True,
            "model_available": model_ok,
            "models": models,
            "message": (
                f"✅ {settings.ollama_model} is ready."
                if model_ok
                else f"⚠️ Ollama running but {settings.ollama_model!r} not found. Run: ollama pull {settings.ollama_model}"
            ),
        }

    except requests.exceptions.ConnectionError:
        return {
            "available": False,
            "models": [],
            "message": f"❌ Cannot reach Ollama at {settings.ollama_base_url}. Start Ollama first.",
        }
    except Exception as exc:
        return {
            "available": False,
            "models": [],
            "message": f"❌ Ollama health check failed: {exc}",
        }
