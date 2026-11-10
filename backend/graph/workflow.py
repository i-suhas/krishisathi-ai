"""
KrishiSathi AI — LangGraph QA Workflow

Full pipeline:

    START
      │
    validate_input
      │
    detect_language
      │
    retrieve_evidence        ─── no_evidence ─── END
      │
    validate_evidence        ─── no_evidence ─── END
      │
    check_safety
      │
    build_context
      │
    generate_answer
      │
    validate_answer
      │
    translate_if_needed
      │
    format_citations
      │
    END

Design decisions:
  - Retrieval is always English-only (multilingual-e5-small cross-language works)
  - Qwen3 generates an English answer grounded in evidence
  - IndicTrans2 translates the English answer to Kannada when needed
  - Safety checks run before and after generation
  - All nodes are pure functions (state → state update)
  - Logging replaces print statements
"""

from __future__ import annotations

import logging
from typing import Any, Dict, List, Optional, TypedDict

from langgraph.graph import StateGraph, END

from backend.rag.retrieval import Retriever
from backend.rag.language_utils import contains_kannada, get_response_language
from backend.llm.ollama_client import OllamaClient
from backend.safety.checker import SafetyChecker
from backend.translation.translator import Translator, TranslationStatus
from config.settings import settings

logger = logging.getLogger(__name__)


# ===========================================================================
# 1. SHARED STATE
# ===========================================================================

class QAState(TypedDict, total=False):
    # Input
    question: str

    # Language detection
    response_language: str          # "English" or "Kannada"
    is_kannada_question: bool

    # Retrieval
    retrieved: List[Dict[str, Any]]

    # Safety
    question_safety_flagged: bool
    question_safety_disclaimer: str
    answer_safety_flagged: bool
    answer_safety_disclaimer: str

    # Context
    context: str
    sources: List[Dict[str, Any]]

    # Generation
    english_answer: str
    final_answer: str

    # Translation
    translation_status: str
    translation_message: str

    # Overall status
    status: str                     # "answered" | "insufficient_evidence" | "error"
    error_message: str


# ===========================================================================
# 2. LANGUAGE DETECTION HELPERS
# ===========================================================================
# Canonical implementations live in backend.rag.language_utils.
# Private aliases kept for backward compatibility within this module.
_contains_kannada = contains_kannada
_get_response_language = get_response_language


# ===========================================================================
# 3. CONTEXT BUILDER
# ===========================================================================

def _build_english_context(
    documents: List[Dict[str, Any]],
    max_documents: int = 5,
    max_chars_per_document: int = 2000,
) -> tuple[str, List[Dict[str, Any]]]:
    """
    Build numbered context blocks from English documents only.
    Returns (context_string, sources_list).
    """
    english_docs = [
        doc for doc in documents
        if str(doc.get("language", "")).strip().lower() == "english"
    ]

    context_parts: list[str] = []
    sources: list[dict] = []

    for i, doc in enumerate(english_docs[:max_documents], start=1):
        content = doc.get("content", "").strip()
        if not content:
            continue

        source_id = f"S{i}"
        source_name = doc.get("source", "Unknown document")
        page = doc.get("page", "Unknown")
        similarity = doc.get("similarity")

        context_parts.append(
            f"[{source_id}]\n"
            f"Document: {source_name}\n"
            f"Page: {page}\n"
            f"Evidence:\n{content[:max_chars_per_document]}"
        )

        sources.append({
            "source_id": source_id,
            "source": source_name,
            "page": page,
            "language": "english",
            "similarity": similarity,
        })

    return "\n\n".join(context_parts), sources


# ===========================================================================
# 4. SYSTEM PROMPT
# ===========================================================================

# Qwen3:1.7b is not reliable for Kannada generation — it hallucinates
# Kannada words. The correct architecture is:
#   1. Always generate a clean English answer (Qwen3 is good at this)
#   2. IndicTrans2 translates to Kannada if the question was in Kannada
#
# This prompt is therefore always English-output only.
_SYSTEM_PROMPT = """You are KrishiSathi AI, an agricultural knowledge assistant.

ROLE:
Answer the agricultural question using ONLY the supplied evidence documents.
Always write your answer in ENGLISH regardless of the question language.
A separate translation step will convert to Kannada if needed.

EVIDENCE RULES:
1. Use ONLY the supplied evidence. Never add facts from your own knowledge.
2. Preserve all numbers, measurements and units exactly as in the evidence.
3. If the evidence does not fully answer the question, say so clearly.
4. Cite sources with [S1], [S2] etc. placed next to the claims they support.
5. Never invent document names, page numbers or citations.

ANSWER FORMAT:
1. Start directly with the answer — no preamble like "Based on the evidence..."
2. Use short bullet points or numbered steps for practical information.
3. Keep language simple and farmer-friendly.
4. Maximum 250 words. Be concise.
5. End with: "Source: [document name], Page [n]" for each cited source.

SAFETY:
Never invent pesticide dosages, fertilizer rates or chemical mixing instructions.
For chemical safety questions, say: "Please consult your local Krishi Vigyan Kendra."
"""


# ===========================================================================
# 5. GRAPH FACTORY
# ===========================================================================

def create_qa_graph(
    retriever: Optional[Retriever] = None,
    llm: Optional[OllamaClient] = None,
    safety_checker: Optional[SafetyChecker] = None,
    translator: Optional[Translator] = None,
):
    """
    Build and compile the KrishiSathi QA LangGraph.

    Accepts pre-built service objects to enable Streamlit caching.
    When called without arguments, creates default instances.
    """
    # Use provided singletons or create defaults.
    _retriever = retriever or Retriever()
    _llm = llm or OllamaClient()
    _safety = safety_checker or SafetyChecker()
    _translator = translator or Translator(
        model_name=settings.translation_model,
        device=settings.translation_device,
        hf_token=settings.huggingface_token,
        enabled=settings.translation_enabled,
    )

    # -----------------------------------------------------------------------
    # NODE IMPLEMENTATIONS
    # -----------------------------------------------------------------------

    def validate_input(state: QAState) -> dict:
        """Validate the incoming question."""
        question = state.get("question", "").strip()
        if not question:
            return {
                "status": "error",
                "error_message": "No question provided.",
                "final_answer": "Please enter a question.",
            }
        return {"question": question}

    def detect_language(state: QAState) -> dict:
        """Detect question language and set response language."""
        question = state["question"]
        is_kannada = _contains_kannada(question)
        response_language = "Kannada" if is_kannada else "English"
        logger.info(
            "[detect_language] question=%r → response_language=%s",
            question[:60],
            response_language,
        )
        return {
            "is_kannada_question": is_kannada,
            "response_language": response_language,
        }

    def retrieve_evidence(state: QAState) -> dict:
        """Retrieve relevant English documents."""
        question = state["question"]
        logger.info("[retrieve_evidence] Searching English documents for: %r", question[:60])

        try:
            documents = _retriever.search(
                question=question,
                top_k=settings.retrieval_top_k,
                language="english",
            )
        except Exception as exc:
            logger.error("[retrieve_evidence] Retrieval failed: %s", exc)
            return {"retrieved": [], "status": "error", "error_message": str(exc)}

        # Additional application-level filter — only English docs.
        english_docs = [
            doc for doc in documents
            if str(doc.get("language", "")).strip().lower() == "english"
        ]

        logger.info("[retrieve_evidence] Found %d English documents.", len(english_docs))
        for doc in english_docs:
            logger.debug(
                "  Source=%s Page=%s Similarity=%s",
                doc.get("source"),
                doc.get("page"),
                doc.get("similarity"),
            )

        return {"retrieved": english_docs}

    def validate_evidence(state: QAState) -> dict:
        """Check that retrieved evidence meets minimum quality."""
        retrieved = state.get("retrieved", [])

        # Filter by minimum similarity threshold.
        min_sim = settings.retrieval_min_similarity
        good_docs = [
            doc for doc in retrieved
            if (doc.get("similarity") or 0.0) >= min_sim
        ]

        logger.info(
            "[validate_evidence] %d/%d docs pass similarity >= %.2f",
            len(good_docs),
            len(retrieved),
            min_sim,
        )

        if not good_docs:
            return {"retrieved": [], "status": "insufficient_evidence"}

        return {"retrieved": good_docs}

    def check_safety(state: QAState) -> dict:
        """Pre-generation safety screening of the question."""
        question = state["question"]
        result = _safety.check_question(question)

        logger.info(
            "[check_safety] flagged=%s categories=%s",
            result.is_flagged,
            result.categories,
        )

        return {
            "question_safety_flagged": result.is_flagged,
            "question_safety_disclaimer": result.disclaimer_text,
        }

    def build_context(state: QAState) -> dict:
        """Build the evidence context string for LLM generation."""
        retrieved = state.get("retrieved", [])
        context, sources = _build_english_context(retrieved)

        logger.info("[build_context] Built context with %d sources.", len(sources))

        return {"context": context, "sources": sources}

    def generate_answer(state: QAState) -> dict:
        """
        Call Qwen3 to generate an evidence-grounded ENGLISH answer.
        Always English — translation to Kannada happens in a separate node.
        This prevents Qwen3:1.7b from hallucinating Kannada words.
        """
        question = state["question"]
        context = state.get("context", "")

        user_prompt = f"""QUESTION:
{question}

EVIDENCE (use only this, nothing else):
{context}

Write a clear, concise English answer using only the evidence above.
Cite sources as [S1], [S2] etc. next to each fact.
If the evidence is insufficient, say exactly: "The knowledge base does not contain enough information to answer this question."
Do not write in Kannada. English only.
"""

        logger.info("[generate_answer] Generating English answer...")

        try:
            answer = _llm.chat(
                system_prompt=_SYSTEM_PROMPT,
                user_prompt=user_prompt,
            )
        except Exception as exc:
            logger.error("[generate_answer] LLM call failed: %s", exc)
            return {
                "english_answer": "",
                "status": "error",
                "error_message": f"LLM generation failed: {exc}",
                "final_answer": (
                    "Sorry, the language model is unavailable. "
                    "Please ensure Ollama is running with qwen3:1.7b."
                ),
            }

        logger.info("[generate_answer] Answer generated (%d chars).", len(answer))
        return {"english_answer": answer}

    def validate_answer(state: QAState) -> dict:
        """Post-generation safety screening of the LLM answer."""
        answer = state.get("english_answer", "")
        result = _safety.check_answer(answer)

        logger.info(
            "[validate_answer] safety_flagged=%s", result.is_flagged
        )

        return {
            "answer_safety_flagged": result.is_flagged,
            "answer_safety_disclaimer": result.disclaimer_text,
        }

    def translate_if_needed(state: QAState) -> dict:
        """
        Translate the English answer to Kannada if the question was Kannada.
        When IndicTrans2 is unavailable, return the English answer with a
        clear bilingual notice — never ask Qwen3 to generate Kannada directly.
        """
        language = state.get("response_language", "English")
        english_answer = state.get("english_answer", "")

        if language != "Kannada":
            logger.info("[translate] English question — no translation needed.")
            return {
                "final_answer": english_answer,
                "translation_status": "not_required",
                "translation_message": "",
            }

        logger.info("[translate] Kannada question — attempting translation...")
        result = _translator.translate(english_answer)
        logger.info("[translate] status=%s", result.status)

        if result.status == TranslationStatus.SUCCESS:
            # Full translation available
            final = result.translated_text
        else:
            # Translation unavailable — prepend a bilingual note, show English answer.
            # Do NOT ask Qwen3 to write Kannada (causes hallucination).
            note = (
                "📌 **ಗಮನಿಸಿ / Note:** ಕನ್ನಡ ಅನುವಾದ ಮಾದರಿ ಪ್ರಸ್ತುತ ಲಭ್ಯವಿಲ್ಲ. "
                "ಕೆಳಗಿನ ಉತ್ತರ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಇದೆ.\n"
                "*(Kannada translation model is not available. "
                "Answer shown in English below.)*\n\n"
                "---\n\n"
            )
            final = note + english_answer

        return {
            "final_answer": final,
            "translation_status": result.status,
            "translation_message": result.message,
        }

    def format_citations(state: QAState) -> dict:
        """Assemble the final answer with safety disclaimers."""
        answer = state.get("final_answer", "")
        q_disclaimer = state.get("question_safety_disclaimer", "")
        a_disclaimer = state.get("answer_safety_disclaimer", "")
        language = state.get("response_language", "English")

        # Append the strongest applicable disclaimer once.
        disclaimer = a_disclaimer or q_disclaimer
        if disclaimer:
            if language == "Kannada":
                from backend.safety.checker import DISCLAIMER_KN
                disclaimer = DISCLAIMER_KN
            answer = f"{answer}\n\n---\n{disclaimer}"

        return {"final_answer": answer, "status": "answered"}

    def no_evidence_response(state: QAState) -> dict:
        """Return an informative response when evidence is insufficient."""
        language = state.get("response_language", "English")

        if language == "Kannada":
            answer = (
                "ಕ್ಷಮಿಸಿ, ಈ ಪ್ರಶ್ನೆಗೆ ಉತ್ತರಿಸಲು ನಮ್ಮ ಕೃಷಿ ದಾಖಲೆಗಳಲ್ಲಿ "
                "ಸಾಕಷ್ಟು ಸಂಬಂಧಿತ ಮಾಹಿತಿ ಲಭ್ಯವಿಲ್ಲ. "
                "ಹೆಚ್ಚಿನ ಮಾಹಿತಿಗಾಗಿ ನಿಮ್ಮ ಸ್ಥಳೀಯ ಕೃಷಿ ವಿಜ್ಞಾನ ಕೇಂದ್ರ "
                "(KVK) ಅಥವಾ ಕೃಷಿ ಅಧಿಕಾರಿಯನ್ನು ಸಂಪರ್ಕಿಸಿ."
            )
        else:
            answer = (
                "I could not find sufficient relevant information in the "
                "agricultural knowledge base to answer this question reliably. "
                "Please consult your local Krishi Vigyan Kendra (KVK) or "
                "agricultural extension officer for guidance on this topic."
            )

        return {
            "final_answer": answer,
            "sources": [],
            "status": "insufficient_evidence",
        }

    def error_response(state: QAState) -> dict:
        """Return a safe error response."""
        msg = state.get("error_message", "An unknown error occurred.")
        language = state.get("response_language", "English")

        if language == "Kannada":
            answer = f"ದೋಷ ಸಂಭವಿಸಿದೆ: {msg}"
        else:
            answer = f"An error occurred: {msg}"

        return {"final_answer": answer}

    # -----------------------------------------------------------------------
    # CONDITIONAL ROUTERS
    # -----------------------------------------------------------------------

    def route_after_input_validation(state: QAState) -> str:
        if state.get("status") == "error":
            return "error_response"
        return "detect_language"

    def route_after_evidence_validation(state: QAState) -> str:
        if not state.get("retrieved"):
            return "no_evidence"
        return "check_safety"

    def route_after_generation(state: QAState) -> str:
        if state.get("status") == "error":
            return "error_response"
        return "validate_answer"

    # -----------------------------------------------------------------------
    # BUILD GRAPH
    # -----------------------------------------------------------------------

    graph = StateGraph(QAState)

    # Add all nodes.
    graph.add_node("validate_input", validate_input)
    graph.add_node("detect_language", detect_language)
    graph.add_node("retrieve_evidence", retrieve_evidence)
    graph.add_node("validate_evidence", validate_evidence)
    graph.add_node("check_safety", check_safety)
    graph.add_node("build_context", build_context)
    graph.add_node("generate_answer", generate_answer)
    graph.add_node("validate_answer", validate_answer)
    graph.add_node("translate_if_needed", translate_if_needed)
    graph.add_node("format_citations", format_citations)
    graph.add_node("no_evidence", no_evidence_response)
    graph.add_node("error_response", error_response)

    # Set entry point.
    graph.set_entry_point("validate_input")

    # Add edges.
    graph.add_conditional_edges(
        "validate_input",
        route_after_input_validation,
        {"error_response": "error_response", "detect_language": "detect_language"},
    )
    graph.add_edge("detect_language", "retrieve_evidence")
    graph.add_edge("retrieve_evidence", "validate_evidence")
    graph.add_conditional_edges(
        "validate_evidence",
        route_after_evidence_validation,
        {"no_evidence": "no_evidence", "check_safety": "check_safety"},
    )
    graph.add_edge("check_safety", "build_context")
    graph.add_edge("build_context", "generate_answer")
    graph.add_conditional_edges(
        "generate_answer",
        route_after_generation,
        {"error_response": "error_response", "validate_answer": "validate_answer"},
    )
    graph.add_edge("validate_answer", "translate_if_needed")
    graph.add_edge("translate_if_needed", "format_citations")
    graph.add_edge("format_citations", END)
    graph.add_edge("no_evidence", END)
    graph.add_edge("error_response", END)

    return graph.compile()
