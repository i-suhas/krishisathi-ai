"""
KrishiSathi AI — Comprehensive Test Suite

Tests cover:
  - Configuration
  - PDF loading
  - Text cleaning
  - Unicode/Kannada preservation
  - Chunking
  - Metadata preservation
  - Embeddings (mocked)
  - Vector store operations (mocked)
  - Retrieval (mocked)
  - Language detection
  - Context construction
  - Citation formatting
  - Insufficient-evidence handling
  - Ollama client error handling
  - Translation (mocked + fallback)
  - Safety checker
  - LangGraph workflow (mocked)

External model calls are mocked so the test suite runs without
downloading models or requiring a running Ollama instance.
"""

from __future__ import annotations

import json
import tempfile
from pathlib import Path
from typing import Any
from unittest.mock import MagicMock, patch

import pytest


# ===========================================================================
# 1. CONFIGURATION TESTS
# ===========================================================================

class TestSettings:
    def test_app_name(self):
        from config.settings import settings
        assert settings.app_name == "KrishiSathi AI"

    def test_ollama_model_configured(self):
        from config.settings import settings
        assert settings.ollama_model
        assert "qwen" in settings.ollama_model.lower() or settings.ollama_model

    def test_ollama_url_format(self):
        from config.settings import settings
        assert settings.ollama_base_url.startswith("http")

    def test_embedding_model_configured(self):
        from config.settings import settings
        assert settings.embedding_model

    def test_paths_are_path_objects(self):
        from config.settings import settings
        assert isinstance(settings.vector_db_dir, Path)
        assert isinstance(settings.data_dir, Path)
        assert isinstance(settings.knowledge_base_dir, Path)

    def test_retrieval_top_k_positive(self):
        from config.settings import settings
        assert settings.retrieval_top_k > 0

    def test_min_similarity_in_range(self):
        from config.settings import settings
        assert 0.0 <= settings.retrieval_min_similarity <= 1.0

    def test_collection_name_set(self):
        from config.settings import settings
        assert settings.collection_name == "krishisathi_agri_knowledge"


# ===========================================================================
# 2. PDF LOADER TESTS
# ===========================================================================

class TestPDFLoader:
    def test_load_nonexistent_raises(self, tmp_path):
        from backend.rag.loaders import load_pdf
        with pytest.raises(FileNotFoundError):
            load_pdf(tmp_path / "nonexistent.pdf")

    def test_load_non_pdf_raises(self, tmp_path):
        from backend.rag.loaders import load_pdf
        txt_file = tmp_path / "test.txt"
        txt_file.write_text("hello")
        with pytest.raises(ValueError, match="Only PDF"):
            load_pdf(txt_file)

    def test_document_id_is_sha256(self, tmp_path):
        from backend.rag.loaders import generate_document_id
        f = tmp_path / "test.bin"
        f.write_bytes(b"test content")
        doc_id = generate_document_id(f)
        assert len(doc_id) == 64
        assert all(c in "0123456789abcdef" for c in doc_id)

    def test_document_id_deterministic(self, tmp_path):
        from backend.rag.loaders import generate_document_id
        f = tmp_path / "test.bin"
        f.write_bytes(b"consistent content")
        id1 = generate_document_id(f)
        id2 = generate_document_id(f)
        assert id1 == id2

    def test_document_id_changes_with_content(self, tmp_path):
        from backend.rag.loaders import generate_document_id
        f = tmp_path / "test.bin"
        f.write_bytes(b"content A")
        id1 = generate_document_id(f)
        f.write_bytes(b"content B")
        id2 = generate_document_id(f)
        assert id1 != id2


# ===========================================================================
# 3. TEXT CLEANER TESTS
# ===========================================================================

class TestTextCleaner:
    def test_clean_basic_text(self):
        from backend.rag.cleaner import clean_text
        result = clean_text("  Hello  world  ")
        assert "Hello" in result
        assert "world" in result

    def test_removes_null_bytes(self):
        from backend.rag.cleaner import clean_text
        result = clean_text("Hello\x00World")
        assert "\x00" not in result
        assert "Hello" in result

    def test_normalizes_multiple_blank_lines(self):
        from backend.rag.cleaner import clean_text
        result = clean_text("Para1\n\n\n\n\nPara2")
        assert "\n\n\n" not in result

    def test_unicode_nfc_normalization(self):
        from backend.rag.cleaner import clean_text
        import unicodedata
        # Compose an NFC character
        text = unicodedata.normalize("NFD", "caf\u00e9")  # NFD form
        result = clean_text(text)
        assert unicodedata.is_normalized("NFC", result)

    def test_preserves_kannada_text(self):
        from backend.rag.cleaner import clean_text
        kannada = "ನೀರಿನ ನಿರ್ವಹಣೆ ಪ್ರಮುಖ ಕೃಷಿ ಪ್ರಕ್ರಿಯೆಯಾಗಿದೆ"
        result = clean_text(kannada)
        assert "ನೀರಿನ" in result
        assert "ಕೃಷಿ" in result

    def test_preserves_numbers(self):
        from backend.rag.cleaner import clean_text
        result = clean_text("Apply 25 kg/ha of urea")
        assert "25" in result
        assert "kg/ha" in result

    def test_raises_on_non_string(self):
        from backend.rag.cleaner import clean_text
        with pytest.raises(TypeError):
            clean_text(123)  # type: ignore

    def test_handles_empty_string(self):
        from backend.rag.cleaner import clean_text
        result = clean_text("")
        assert result == ""


# ===========================================================================
# 4. CHUNKER TESTS
# ===========================================================================

class TestChunker:
    def _make_page(self, content: str, page: int = 1) -> dict:
        return {
            "document_id": "test_doc_id",
            "source": "test.pdf",
            "title": "Test Document",
            "page": page,
            "total_pages": 3,
            "language": "english",
            "file_type": "pdf",
            "content": content,
        }

    def test_creates_chunks(self):
        from backend.rag.chunker import create_chunks
        pages = [self._make_page("A " * 600)]  # 1200 chars
        chunks = create_chunks(pages)
        assert len(chunks) >= 1

    def test_metadata_preserved(self):
        from backend.rag.chunker import create_chunks
        pages = [self._make_page("Agriculture " * 100, page=3)]
        chunks = create_chunks(pages)
        assert len(chunks) > 0
        for chunk in chunks:
            assert chunk["metadata"]["page"] == 3
            assert chunk["metadata"]["source"] == "test.pdf"
            assert chunk["metadata"]["language"] == "english"

    def test_empty_page_skipped(self):
        from backend.rag.chunker import create_chunks
        pages = [self._make_page("")]
        chunks = create_chunks(pages)
        assert len(chunks) == 0

    def test_invalid_chunk_size_raises(self):
        from backend.rag.chunker import create_chunks
        with pytest.raises(ValueError):
            create_chunks([], chunk_size=0)

    def test_invalid_overlap_raises(self):
        from backend.rag.chunker import create_chunks
        with pytest.raises(ValueError):
            create_chunks([], chunk_size=100, chunk_overlap=200)

    def test_chunk_index_in_metadata(self):
        from backend.rag.chunker import create_chunks
        pages = [self._make_page("Test content. " * 200)]
        chunks = create_chunks(pages)
        assert "chunk_index" in chunks[0]["metadata"]


# ===========================================================================
# 5. INGESTION TESTS
# ===========================================================================

class TestIngestion:
    def test_save_and_load_chunks(self, tmp_path):
        from backend.rag.ingestion import save_chunks, load_chunks
        chunks = [
            {"content": "Test content", "metadata": {"page": 1, "source": "doc.pdf"}}
        ]
        path = tmp_path / "chunks.jsonl"
        save_chunks(chunks, path)
        loaded = load_chunks(path)
        assert len(loaded) == 1
        assert loaded[0]["content"] == "Test content"

    def test_load_missing_file_raises(self, tmp_path):
        from backend.rag.ingestion import load_chunks
        with pytest.raises(FileNotFoundError):
            load_chunks(tmp_path / "missing.jsonl")

    def test_load_invalid_json_raises(self, tmp_path):
        from backend.rag.ingestion import load_chunks
        path = tmp_path / "bad.jsonl"
        path.write_text("not valid json\n")
        with pytest.raises(ValueError, match="Invalid JSON"):
            load_chunks(path)

    def test_save_creates_parent_dirs(self, tmp_path):
        from backend.rag.ingestion import save_chunks
        path = tmp_path / "nested" / "dir" / "chunks.jsonl"
        save_chunks([{"content": "x", "metadata": {}}], path)
        assert path.exists()


# ===========================================================================
# 6. LANGUAGE DETECTION TESTS
# ===========================================================================

class TestLanguageDetection:
    def test_english_question(self):
        from backend.rag.language_utils import contains_kannada, get_response_language
        assert not contains_kannada("What is paddy cultivation?")
        assert get_response_language("What is paddy cultivation?") == "English"

    def test_kannada_question(self):
        from backend.rag.language_utils import contains_kannada, get_response_language
        q = "ಭತ್ತದ ಬೆಳೆಗೆ ನೀರಿನ ನಿರ್ವಹಣೆ ಹೇಗೆ?"
        assert contains_kannada(q)
        assert get_response_language(q) == "Kannada"

    def test_mixed_language_detects_kannada(self):
        from backend.rag.language_utils import contains_kannada
        mixed = "Water ನಿರ್ವಹಣೆ management"
        assert contains_kannada(mixed)

    def test_numbers_not_kannada(self):
        from backend.rag.language_utils import contains_kannada
        assert not contains_kannada("Apply 25 kg/ha")

    def test_empty_string_not_kannada(self):
        from backend.rag.language_utils import contains_kannada
        assert not contains_kannada("")


# ===========================================================================
# 7. CONTEXT BUILDER TESTS
# ===========================================================================

class TestContextBuilder:
    def _make_doc(self, source: str, page: int, content: str, similarity: float = 0.85) -> dict:
        return {
            "content": content,
            "source": source,
            "title": source.replace(".pdf", ""),
            "page": page,
            "language": "english",
            "similarity": similarity,
        }

    def test_builds_numbered_sources(self):
        from backend.graph.workflow import _build_english_context
        docs = [self._make_doc("water.pdf", 1, "Water management content")]
        context, sources = _build_english_context(docs)
        assert "[S1]" in context
        assert len(sources) == 1
        assert sources[0]["source_id"] == "S1"

    def test_excludes_kannada_docs(self):
        from backend.graph.workflow import _build_english_context
        docs = [
            self._make_doc("water.pdf", 1, "English content"),
        ]
        docs[0]["language"] = "kannada"
        context, sources = _build_english_context(docs)
        assert len(sources) == 0

    def test_max_documents_respected(self):
        from backend.graph.workflow import _build_english_context
        docs = [self._make_doc(f"doc{i}.pdf", i, f"Content {i}") for i in range(10)]
        _, sources = _build_english_context(docs, max_documents=3)
        assert len(sources) <= 3

    def test_empty_docs_returns_empty(self):
        from backend.graph.workflow import _build_english_context
        context, sources = _build_english_context([])
        assert context == ""
        assert sources == []

    def test_source_has_required_keys(self):
        from backend.graph.workflow import _build_english_context
        docs = [self._make_doc("test.pdf", 2, "content")]
        _, sources = _build_english_context(docs)
        assert "source_id" in sources[0]
        assert "source" in sources[0]
        assert "page" in sources[0]


# ===========================================================================
# 8. SAFETY CHECKER TESTS
# ===========================================================================

class TestSafetyChecker:
    def test_clean_question_not_flagged(self):
        from backend.safety.checker import SafetyChecker
        checker = SafetyChecker()
        result = checker.check_question("What are the water management practices?")
        assert not result.is_flagged

    def test_pesticide_question_flagged(self):
        from backend.safety.checker import SafetyChecker
        checker = SafetyChecker()
        result = checker.check_question("How much chlorpyrifos should I apply?")
        assert result.is_flagged
        assert result.requires_disclaimer

    def test_dosage_question_flagged(self):
        from backend.safety.checker import SafetyChecker
        checker = SafetyChecker()
        result = checker.check_question("What is the dose of urea per hectare?")
        assert result.is_flagged

    def test_herbicide_flagged(self):
        from backend.safety.checker import SafetyChecker
        checker = SafetyChecker()
        result = checker.check_question("Which herbicide should I use for weeds?")
        assert result.is_flagged

    def test_disclaimer_text_not_empty_when_required(self):
        from backend.safety.checker import SafetyChecker
        checker = SafetyChecker()
        result = checker.check_question("How much pesticide to apply?")
        if result.requires_disclaimer:
            assert len(result.disclaimer_text) > 10

    def test_answer_check_flags_fabricated_dose(self):
        from backend.safety.checker import SafetyChecker
        checker = SafetyChecker()
        # Simulate LLM hallucinating a specific dose
        answer = "Apply 2.5 ml per litre of water for best results."
        result = checker.check_answer(answer)
        assert result.is_flagged

    def test_kannada_disclaimer_available(self):
        from backend.safety.checker import SafetyChecker
        checker = SafetyChecker()
        kn = checker.get_disclaimer("kannada")
        # Must contain at least some Kannada
        assert any("\u0C80" <= c <= "\u0CFF" for c in kn)

    def test_categories_property(self):
        from backend.safety.checker import SafetyChecker
        checker = SafetyChecker()
        result = checker.check_question("How much fungicide per litre?")
        assert isinstance(result.categories, list)


# ===========================================================================
# 9. TRANSLATION TESTS (mocked + fallback)
# ===========================================================================

class TestTranslator:
    def test_disabled_returns_original(self):
        from backend.translation.translator import Translator, TranslationStatus
        translator = Translator(enabled=False)
        result = translator.translate("Hello world")
        assert result.status == TranslationStatus.DISABLED
        assert result.translated_text == "Hello world"

    def test_empty_input_handled(self):
        from backend.translation.translator import Translator, TranslationStatus
        translator = Translator(enabled=False)
        result = translator.translate("")
        assert result.translated_text == ""

    def test_unavailable_returns_english_fallback(self):
        from backend.translation.translator import Translator, TranslationStatus
        # No HF token, will fail to load model
        translator = Translator(enabled=True, hf_token="")
        # Simulate that load was attempted and failed
        translator._load_attempted = True
        translator._available = False
        result = translator.translate("Water management for paddy")
        assert result.status == TranslationStatus.UNAVAILABLE
        assert result.translated_text == "Water management for paddy"
        assert len(result.message) > 10

    def test_success_flag_on_success(self):
        from backend.translation.translator import TranslationResult, TranslationStatus
        result = TranslationResult(
            translated_text="ನೀರಿನ ನಿರ್ವಹಣೆ",
            status=TranslationStatus.SUCCESS,
            source_text="Water management",
        )
        assert result.success is True

    def test_failure_flag_on_unavailable(self):
        from backend.translation.translator import TranslationResult, TranslationStatus
        result = TranslationResult(
            translated_text="Water management",
            status=TranslationStatus.UNAVAILABLE,
            source_text="Water management",
        )
        assert result.success is False


# ===========================================================================
# 10. OLLAMA CLIENT TESTS (mocked)
# ===========================================================================

class TestOllamaClient:
    @patch("requests.post")
    def test_successful_chat(self, mock_post):
        from backend.llm.ollama_client import OllamaClient
        mock_response = MagicMock()
        mock_response.ok = True
        mock_response.json.return_value = {
            "message": {"content": "Paddy needs 1200mm of water."}
        }
        mock_post.return_value = mock_response

        client = OllamaClient()
        result = client.chat(
            system_prompt="You are a farming assistant.",
            user_prompt="Water requirements for paddy?",
        )
        assert "1200" in result or "water" in result.lower()

    @patch("requests.post")
    def test_http_error_raises_runtime(self, mock_post):
        from backend.llm.ollama_client import OllamaClient
        mock_response = MagicMock()
        mock_response.ok = False
        mock_response.status_code = 500
        mock_response.text = "Internal Server Error"
        mock_post.return_value = mock_response

        client = OllamaClient()
        with pytest.raises(RuntimeError, match="Ollama HTTP 500"):
            client.chat("system", "user")

    @patch("requests.post")
    def test_connection_error_raises_runtime(self, mock_post):
        import requests as req
        from backend.llm.ollama_client import OllamaClient
        mock_post.side_effect = req.exceptions.ConnectionError("refused")

        client = OllamaClient()
        with pytest.raises(RuntimeError, match="Ollama request failed"):
            client.chat("system", "user")

    @patch("requests.post")
    def test_malformed_response_raises_runtime(self, mock_post):
        from backend.llm.ollama_client import OllamaClient
        mock_response = MagicMock()
        mock_response.ok = True
        mock_response.json.return_value = {"unexpected": "structure"}
        mock_post.return_value = mock_response

        client = OllamaClient()
        with pytest.raises(RuntimeError, match="Unexpected response"):
            client.chat("system", "user")


# ===========================================================================
# 11. VECTOR STORE TESTS (mocked)
# ===========================================================================

class TestVectorStore:
    def test_count_zero_on_empty(self, tmp_path):
        from backend.rag.vector_store import VectorStore
        vs = VectorStore(
            persist_directory=str(tmp_path / "test_db"),
            collection_name="test_collection",
        )
        assert vs.count() == 0

    def test_upsert_and_count(self, tmp_path):
        from backend.rag.vector_store import VectorStore
        vs = VectorStore(
            persist_directory=str(tmp_path / "test_db"),
            collection_name="test_upsert",
        )
        chunks = [
            {
                "content": "Water management for paddy",
                "metadata": {
                    "document_id": "doc1",
                    "source": "water.pdf",
                    "title": "Water",
                    "page": 1,
                    "total_pages": 3,
                    "language": "english",
                    "file_type": "pdf",
                    "chunk_index": 0,
                    "start_index": 0,
                },
            }
        ]
        embeddings = [[0.1] * 384]  # multilingual-e5-small dimension
        vs.upsert_chunks(chunks, embeddings)
        assert vs.count() == 1

    def test_upsert_mismatch_raises(self, tmp_path):
        from backend.rag.vector_store import VectorStore
        vs = VectorStore(
            persist_directory=str(tmp_path / "test_db"),
            collection_name="test_mismatch",
        )
        with pytest.raises(ValueError, match="must match"):
            vs.upsert_chunks([{"content": "x", "metadata": {}}], [])

    def test_query_empty_returns_empty(self, tmp_path):
        from backend.rag.vector_store import VectorStore
        vs = VectorStore(
            persist_directory=str(tmp_path / "test_db"),
            collection_name="test_query",
        )
        result = vs.query([0.1] * 384, top_k=5)
        assert result["documents"] == [[]]


# ===========================================================================
# 12. MARKET DATA TESTS
# ===========================================================================

class TestMarketData:
    def test_loads_csv(self):
        from backend.market.data import MarketDataLoader
        loader = MarketDataLoader()
        df = loader.load()
        assert len(df) > 0

    def test_crops_list_non_empty(self):
        from backend.market.data import MarketDataLoader
        loader = MarketDataLoader()
        crops = loader.get_crops()
        assert len(crops) > 0
        assert isinstance(crops[0], str)

    def test_markets_list_non_empty(self):
        from backend.market.data import MarketDataLoader
        loader = MarketDataLoader()
        markets = loader.get_markets()
        assert len(markets) > 0

    def test_price_trend_filtered_by_market(self):
        from backend.market.data import MarketDataLoader
        loader = MarketDataLoader()
        crops = loader.get_crops()
        markets = loader.get_markets()
        df = loader.get_price_trend(crops[0], markets[0])
        assert "market" in df.columns
        assert all(df["market"] == markets[0])

    def test_latest_prices_has_expected_columns(self):
        from backend.market.data import MarketDataLoader
        loader = MarketDataLoader()
        df = loader.get_latest_prices()
        assert "crop" in df.columns
        assert "market" in df.columns
        assert "price_per_quintal_inr" in df.columns

    def test_price_summary_keys(self):
        from backend.market.data import MarketDataLoader
        loader = MarketDataLoader()
        crops = loader.get_crops()
        summary = loader.get_price_summary(crops[0])
        assert "min_price" in summary
        assert "max_price" in summary
        assert "mean_price" in summary

    def test_missing_csv_raises(self, tmp_path):
        from backend.market.data import MarketDataLoader
        loader = MarketDataLoader(csv_path=tmp_path / "missing.csv")
        with pytest.raises(FileNotFoundError):
            loader.load()


# ===========================================================================
# 13. WORKFLOW TESTS (fully mocked)
# ===========================================================================

class TestWorkflow:
    def _make_mock_retriever(self, docs: list = None) -> MagicMock:
        """Return a mock Retriever that returns specified docs."""
        retriever = MagicMock()
        retriever.search.return_value = docs or [
            {
                "content": "Paddy requires 1100-1250mm of water during the crop period.",
                "source": "water managment.pdf",
                "title": "water managment",
                "page": 1,
                "language": "english",
                "similarity": 0.87,
            }
        ]
        return retriever

    def _make_mock_llm(self, answer: str = "Paddy needs careful water management.") -> MagicMock:
        llm = MagicMock()
        llm.chat.return_value = answer
        return llm

    def _make_mock_safety(self, flagged: bool = False) -> MagicMock:
        from backend.safety.checker import SafetyCheckResult
        safety = MagicMock()
        result = SafetyCheckResult(
            is_flagged=flagged,
            requires_disclaimer=flagged,
            disclaimer_text="⚠️ Safety notice." if flagged else "",
        )
        safety.check_question.return_value = result
        safety.check_answer.return_value = result
        return safety

    def _make_mock_translator(self, translated: str = None) -> MagicMock:
        from backend.translation.translator import TranslationResult, TranslationStatus
        translator = MagicMock()
        translator.translate.return_value = TranslationResult(
            translated_text=translated or "ನೀರಿನ ನಿರ್ವಹಣೆ ಪ್ರಮುಖ.",
            status=TranslationStatus.SUCCESS,
            source_text="Water management is important.",
        )
        return translator

    def test_english_question_answered(self):
        from backend.graph.workflow import create_qa_graph
        graph = create_qa_graph(
            retriever=self._make_mock_retriever(),
            llm=self._make_mock_llm(),
            safety_checker=self._make_mock_safety(),
            translator=self._make_mock_translator(),
        )
        result = graph.invoke({"question": "What are paddy water requirements?"})
        assert result["status"] == "answered"
        assert len(result["final_answer"]) > 0
        assert len(result["sources"]) > 0

    def test_kannada_question_answered(self):
        from backend.graph.workflow import create_qa_graph
        graph = create_qa_graph(
            retriever=self._make_mock_retriever(),
            llm=self._make_mock_llm(),
            safety_checker=self._make_mock_safety(),
            translator=self._make_mock_translator(),
        )
        result = graph.invoke({
            "question": "ಭತ್ತದ ಬೆಳೆಗೆ ನೀರಿನ ನಿರ್ವಹಣೆ ಹೇಗೆ?"
        })
        assert result["response_language"] == "Kannada"
        assert result["status"] == "answered"

    def test_no_evidence_path(self):
        from backend.graph.workflow import create_qa_graph
        graph = create_qa_graph(
            retriever=self._make_mock_retriever(docs=[]),
            llm=self._make_mock_llm(),
            safety_checker=self._make_mock_safety(),
            translator=self._make_mock_translator(),
        )
        result = graph.invoke({"question": "Tell me about Mars farming?"})
        assert result["status"] == "insufficient_evidence"

    def test_empty_question_handled(self):
        from backend.graph.workflow import create_qa_graph
        graph = create_qa_graph(
            retriever=self._make_mock_retriever(),
            llm=self._make_mock_llm(),
            safety_checker=self._make_mock_safety(),
            translator=self._make_mock_translator(),
        )
        result = graph.invoke({"question": "   "})
        assert result["status"] == "error"

    def test_sources_have_required_fields(self):
        from backend.graph.workflow import create_qa_graph
        graph = create_qa_graph(
            retriever=self._make_mock_retriever(),
            llm=self._make_mock_llm(),
            safety_checker=self._make_mock_safety(),
            translator=self._make_mock_translator(),
        )
        result = graph.invoke({"question": "Water management for paddy?"})
        for source in result.get("sources", []):
            assert "source_id" in source
            assert "source" in source
            assert "page" in source

    def test_safety_flagged_adds_disclaimer(self):
        from backend.graph.workflow import create_qa_graph
        graph = create_qa_graph(
            retriever=self._make_mock_retriever(),
            llm=self._make_mock_llm(),
            safety_checker=self._make_mock_safety(flagged=True),
            translator=self._make_mock_translator(),
        )
        result = graph.invoke({"question": "How much chlorpyrifos to apply?"})
        # Disclaimer should be in final answer
        assert "Safety" in result["final_answer"] or "⚠️" in result["final_answer"]
