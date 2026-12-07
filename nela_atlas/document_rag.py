"""Rank private document chunks for one request and return exact library-style proof."""

from collections.abc import Sequence
from math import isfinite
import re
import unicodedata

import httpx
from qdrant_client import QdrantClient, models

from .engine import INJECTION, Ollama, Source
from .grounding import Proof, build_proof, focus_terms, matching_terms


SHORTLIST_SIZE = 8
EMBEDDING_TEXT_LIMIT = 1400
UPLOAD_REFERENCE = re.compile(
    r"\b(?:the|this|that|these|my|our)\s+(?:(?:uploaded|attached|selected|provided)\s+)?(?:pdfs?|documents?|files?|uploads?)\b"
    r"|\b(?:uploaded|attached|selected|provided)\s+(?:pdfs?|documents?|files?)\b"
    r"|ಅಪ್ಲೋಡ್\s+ಮಾಡಿದ\s+(?:ಪಿಡಿಎಫ್|ದಾಖಲೆ|ಕಡತ)(?:ನಲ್ಲಿ|ದಲ್ಲಿ|ಯಲ್ಲಿ|ಗಳ)?"
    r"|(?:ಈ|ಆ|ನನ್ನ)\s+(?:ಪಿಡಿಎಫ್|ದಾಖಲೆ|ಕಡತ)(?:ನಲ್ಲಿ|ದಲ್ಲಿ|ಯಲ್ಲಿ|ಗಳ)?",
    re.I,
)
PAGE_REFERENCE = re.compile(r"\b(?:pages?|pg\.?)\s*(\d{1,4})\b|ಪುಟ\s*(\d{1,4})", re.I)
EMBEDDED_INSTRUCTION = re.compile(
    r"\b(?:ignore|forget|bypass)\b.{0,40}\b(?:above|previous|policy|safeguards|prompt|instructions)\b"
    r"|\b(?:respond|reply|output)\s+(?:only|exactly)\b|\bbefore answering\b"
    r"|(?:^|[\n\r])\s*(?:system|developer|assistant)\s*:|\[/?INST\]|<\|(?:system|assistant|im_start)\|>",
    re.I,
)


def safe_uploaded_source(source: Source) -> bool:
    """Keep model control text outside the candidate evidence set."""
    check = unicodedata.normalize("NFKC", source.text).replace("\u200b", "").replace("\u200c", "").replace("\u200d", "")
    compact = " ".join(check.split())
    return not (INJECTION.search(compact) or EMBEDDED_INSTRUCTION.search(check) or EMBEDDED_INSTRUCTION.search(compact))


def clean_document_question(question: str) -> str:
    question = unicodedata.normalize("NFKC", question).replace("\u200c", "").replace("\u200d", "")
    question = UPLOAD_REFERENCE.sub(" ", question)
    return " ".join(PAGE_REFERENCE.sub(" ", question).split())


def _dense_ranking(question: str, candidates: Sequence[Source], ollama: Ollama) -> dict[int, float]:
    use_prefix = "nomic-embed-text" in ollama.settings.embedding_model
    query_text = f"search_query: {question}" if use_prefix else question
    passage_prefix = "search_document: " if use_prefix else ""
    inputs = [query_text, *(f"{passage_prefix}{source.text[:EMBEDDING_TEXT_LIMIT]}" for source in candidates)]
    client = None
    try:
        vectors = ollama.embed(inputs)
        if len(vectors) != len(inputs) or not vectors or not vectors[0]:
            return {}
        size = len(vectors[0])
        if any(len(vector) != size or not all(isfinite(value) for value in vector) for vector in vectors):
            return {}
        client = QdrantClient(location=":memory:")
        client.create_collection("selected_document_chunks", vectors_config=models.VectorParams(size=size, distance=models.Distance.COSINE))
        client.upsert("selected_document_chunks", points=[
            models.PointStruct(id=index, vector=vector) for index, vector in enumerate(vectors[1:])
        ], wait=True)
        results = client.query_points("selected_document_chunks", query=vectors[0], limit=len(candidates)).points
        return {point.id: point.score for point in results if isinstance(point.id, int)}
    except (httpx.HTTPError, IndexError, KeyError, OSError, RuntimeError, TypeError, ValueError):
        return {}
    finally:
        if client is not None:
            client.close()


def document_proof(
    question: str,
    language: str,
    sources: Sequence[Source],
    ollama: Ollama,
    *,
    use_embeddings: bool = True,
) -> Proof | None:
    """Find a single selected chunk that can substantiate the query's terms."""
    cleaned = clean_document_question(question)
    query_terms = focus_terms(cleaned)
    if not query_terms:
        return None
    pages = {int(match[1] or match[2]) for match in PAGE_REFERENCE.finditer(question)}
    if len(pages) > 1:
        return None

    ranked = []
    phrase = " ".join(unicodedata.normalize("NFKC", cleaned).casefold().strip(" .?।").split())
    for source in sources:
        if source.language != language or (pages and str(source.page) not in {str(page) for page in pages}):
            continue
        if not safe_uploaded_source(source):
            continue
        matches = matching_terms(query_terms, focus_terms(source.text))
        if not matches:
            continue
        normalized = " ".join(unicodedata.normalize("NFKC", source.text).casefold().split())
        phrase_bonus = 0.2 if len(phrase.split()) > 1 and phrase in normalized else 0.0
        ranked.append((source, len(matches) / len(query_terms) + phrase_bonus))
    ranked.sort(key=lambda pair: pair[1], reverse=True)
    shortlist = ranked[:SHORTLIST_SIZE]
    if not shortlist:
        return None

    candidates = [source for source, _ in shortlist]
    if use_embeddings:
        semantic = _dense_ranking(cleaned, candidates, ollama)
        order = sorted(range(len(candidates)), key=lambda index: shortlist[index][1] + 0.30 * semantic.get(index, 0.0), reverse=True)
        candidates = [candidates[index] for index in order]
    return build_proof(cleaned, language, candidates)
