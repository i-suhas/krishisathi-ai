# KrishiSathi AI — Project Audit

**Audited:** 2026-11-10  
**Auditor:** Kiro AI Engineering Review  
**Repository:** `krishisathi-ai-phase1-starter/krishisathi-ai`

---

## 1. Repository Overview

The project root contains a Python 3.13 Streamlit application targeting multilingual agricultural question-answering. The virtual environment is Windows-native (`.venv/Scripts/`). The ChromaDB vector store is populated (`chroma.sqlite3`, ~1.9 MB) and `data/processed/chunks.jsonl` exists (~325 KB), indicating the PDF ingestion and embedding pipelines have been run at least once.

---

## 2. What Exists (Verified)

### 2.1 Installed packages (from `.venv/Lib/site-packages`)

| Package | Version | Status |
|---|---|---|
| streamlit | 1.67.0 | ✅ Installed |
| langchain-core | 1.7.6 | ✅ Installed |
| langchain-text-splitters | 1.1.3 | ✅ Installed |
| langgraph | 1.2.20 | ✅ Installed |
| chromadb | 1.5.9 | ✅ Installed |
| sentence-transformers | 6.2.0 | ✅ Installed |
| pymupdf | 2.1 | ✅ Installed |
| torch | 2.15.0 | ✅ Installed |
| transformers | 4.57.6 | ✅ Installed |
| accelerate | 1.15.0 | ✅ Installed |
| tokenizers | 0.22.2 | ✅ Installed |
| sentencepiece | 0.2.3 | ✅ Installed |
| IndicTransToolkit | 1.1.1 | ✅ Installed |
| huggingface-hub | 0.36.2 | ✅ Installed |
| requests | 2.34.2 | ✅ Installed |
| pandas | 3.1.1 | ✅ Installed |
| numpy | 2.5.4 | ✅ Installed |
| pytest | 9.2.0 | ✅ Installed |
| python-dotenv | 1.2.4 | ✅ Installed |
| pydantic | 2.14.3 | ✅ Installed |
| ruff | 0.17.4 | ✅ Installed |
| sacrebleu | 2.6.0 | ✅ Installed |
| altair | 6.3.0 | ✅ Installed (via streamlit) |

**Not installed:** `plotly` (not in .venv), `langdetect` (not installed — language detection uses Unicode range check instead).

### 2.2 Source files

| File | Lines | Assessment |
|---|---|---|
| `app.py` | ~54 | Phase 1 scaffold only. No RAG, no pages. |
| `config/settings.py` | ~20 | Missing: vector_db path, translation toggle, embedding model name, safety flags |
| `backend/rag/loaders.py` | ~52 | ✅ Working. SHA-256 ID, page extraction, scanned-PDF detection |
| `backend/rag/cleaner.py` | ~38 | ✅ Working. Unicode NFC, whitespace normalization |
| `backend/rag/chunker.py` | ~56 | ✅ Working. RecursiveCharacterTextSplitter, metadata preserved |
| `backend/rag/ingestion.py` | ~56 | ✅ Working. process_pdf, save_chunks, load_chunks |
| `backend/rag/embeddings.py` | ~58 | ✅ Working. multilingual-e5-small, passage/query prefix, normalized |
| `backend/rag/vector_store.py` | ~100 | ✅ Working. ChromaDB cosine similarity, metadata filter |
| `backend/rag/retrieval.py` | ~68 | ✅ Working. Retriever.search(question, top_k, language) |
| `backend/rag/context_builder.py` | ~52 | ✅ Working but duplicated — workflow.py has its own context builder |
| `backend/llm/ollama_client.py` | ~62 | ✅ Working. think=False, temperature=0.2, timeout=(10,180) |
| `backend/graph/workflow.py` | ~280 | ⚠️ Partially working. Missing safety check, missing translation, hardcoded retriever/LLM init |
| `backend/safety/__init__.py` | 0 | ❌ Empty — no checker implemented |
| `backend/market/__init__.py` | 0 | ❌ Empty — no market data module |
| `backend/translation/` | — | ❌ Does not exist |
| `backend/services/` | — | ❌ Does not exist |
| `frontend/components/__init__.py` | 0 | ❌ Empty |
| `tests/test_config.py` | ~5 | Minimal — only 2 assertions |
| `evaluation/.gitkeep` | 0 | ❌ Empty |
| `scripts/test_translation.py` | ~95 | ⚠️ Correct code, but blocked by 403 GatedRepoError on HF model |
| `scripts/test_qa.py` | ~52 | ✅ Runs the full LangGraph workflow |
| `requirements.txt` | 4 lines | ❌ Severely incomplete — only streamlit, requests, python-dotenv, pydantic |

### 2.3 Data

| Path | Status |
|---|---|
| `data/knowledge_base/english/water managment.pdf` | ✅ Present (~1.2 MB) |
| `data/knowledge_base/english/paddy.pdf` | ⚠️ Present but only 32 bytes — likely corrupt or empty |
| `data/knowledge_base/kannada/sahajakrishi.pdf` | ✅ Present (~4 MB) |
| `data/knowledge_base/kannada/organic_farm.pdf` | ✅ Present (~30 KB) |
| `data/processed/chunks.jsonl` | ✅ Present (~325 KB, ingested) |
| `data/vector_db/chroma.sqlite3` | ✅ Present (~1.9 MB, populated) |
| `data/market/` | ❌ Empty — no market data files |

---

## 3. Working Components (Verified)

1. **PDF loading** — PyMuPDF page extraction, SHA-256 IDs, scanned-PDF detection
2. **Text cleaning** — Unicode NFC normalization, Kannada preservation, whitespace normalization
3. **Chunking** — RecursiveCharacterTextSplitter with metadata preservation
4. **Ingestion pipeline** — JSONL output with clean metadata
5. **Embeddings** — multilingual-e5-small, passage/query prefix, normalized, CPU inference
6. **Vector store** — ChromaDB persistent storage, cosine similarity, language metadata filtering
7. **Retrieval** — Retriever.search() with language filter, similarity scoring (confirmed: similarity ~0.87 for water management query)
8. **Ollama client** — HTTP chat, think=False, structured system/user prompts, timeout
9. **LangGraph workflow** — 4-node graph (retrieve → context → generate → END / no_evidence → END)
10. **Language detection** — Unicode range check for Kannada (U+0C80–U+0CFF)
11. **Configuration** — dotenv-based settings dataclass

---

## 4. Incomplete Components

### 4.1 Translation (BLOCKED)
- `IndicTransToolkit` is installed and `IndicProcessor` imports successfully
- `scripts/test_translation.py` is correctly written
- **Blocker:** `ai4bharat/indictrans2-en-indic-dist-200M` requires Hugging Face account approval (GatedRepoError 403)
- **Action:** Build translator with graceful fallback; expose translation availability flag in config

### 4.2 Agricultural safety checker
- `backend/safety/__init__.py` is empty
- No keyword detection, no pre/post-generation safety checks implemented

### 4.3 Market data module
- `backend/market/__init__.py` is empty
- No synthetic data, no market CSV, no chart components

### 4.4 Streamlit application
- `app.py` is the Phase 1 scaffold only (Ollama ping, single text area)
- No multi-page navigation, no chat interface, no sources panel, no market page

### 4.5 Service layer
- No `backend/services/` directory
- Streamlit reruns will reinitialize the embedding model and ChromaDB on every interaction without caching

### 4.6 Frontend components
- `frontend/components/` is empty
- No reusable chat, sources, or chart components

### 4.7 Evaluation
- `evaluation/` contains only `.gitkeep`
- No evaluation dataset, no evaluation script

### 4.8 `context_builder.py` duplication
- `backend/rag/context_builder.py` implements `build_context()`
- `backend/graph/workflow.py` duplicates this as `build_english_context()`
- These are not wired together — the workflow does not use the RAG module's context builder

---

## 5. Known Bugs

| # | Bug | File | Impact |
|---|---|---|---|
| B1 | `app.py` calls `client.chat(question)` with one arg — `OllamaClient.chat()` requires `system_prompt` and `user_prompt` | `app.py:49` | App crashes on submit |
| B2 | `requirements.txt` only lists 4 packages — running `pip install -r requirements.txt` will fail to install the actual stack | `requirements.txt` | Reproducibility broken |
| B3 | `paddy.pdf` is 32 bytes — almost certainly corrupt or a stub placeholder | `data/knowledge_base/english/paddy.pdf` | Ingestion will fail or produce empty chunks for this file |
| B4 | Vector store path is hardcoded as `"data/vector_db"` in `VectorStore.__init__` — ignores any configured path | `vector_store.py:12` | Path mismatch if config changes |
| B5 | Workflow creates `Retriever()` and `OllamaClient()` inside `create_qa_graph()` — no caching, models reload on every graph creation | `workflow.py` | Performance issue in Streamlit |
| B6 | `ollama_client.py` imports `from urllib import response` — unused import, shadowing risk | `ollama_client.py:2` | Minor, but pollutes namespace |
| B7 | Settings `data_dir` is a `Path` but no vector_db, processed, or model path fields exist | `settings.py` | Config is incomplete |
| B8 | `.gitignore` does not exclude `data/knowledge_base/` — private PDFs may be committed | `.gitignore` | Security/privacy concern |

---

## 6. Technical Debt

1. **Duplicated context building logic** — `context_builder.py` and `workflow.py` both implement context assembly. Should use one canonical implementation.
2. **No `@st.cache_resource` wrappers** — heavy models will reload on every Streamlit interaction
3. **No type annotations on workflow nodes** — reduces IDE support and readability
4. **Print-based logging in workflow** — should use Python `logging` module
5. **No input validation** in the Streamlit UI
6. **`requirements.txt` is not the installed-packages spec** — should be regenerated from the venv

---

## 7. Missing Functionality

1. Translation pipeline (`backend/translation/translator.py`)
2. Safety checker (`backend/safety/checker.py`)
3. Market data (`backend/market/data.py`, `data/market/demo_prices.csv`)
4. Multi-page Streamlit app with professional UI
5. Frontend component library
6. Service singleton layer
7. Comprehensive test suite (only 1 test file with 2 assertions)
8. Evaluation dataset and script
9. Dockerfile and `.dockerignore`
10. Professional README with architecture diagram and setup instructions
11. Voice input integration

---

## 8. Security Concerns

1. `.gitignore` lacks `data/knowledge_base/` exclusion — farmer PDFs could be committed
2. `.env` is ignored, but `.env.example` has no `HUGGINGFACE_TOKEN` placeholder
3. No input sanitization on user questions before passing to LLM

---

## 9. Deployment Blockers

1. **Ollama is local-only** — cloud deployment cannot reach `localhost:11434`; needs a public LLM endpoint or demo/offline mode
2. **IndicTrans2 model is gated** — requires HF access approval
3. **ChromaDB vector data** — needs to be bundled or rebuilt at deploy time
4. **`requirements.txt` is incomplete** — Docker build will fail without full requirements

---

## 10. Prioritized Action Plan

### P0 — Fix bugs first
- Fix `app.py` chat call signature (B1)
- Fix `requirements.txt` (B2)
- Fix `vector_store.py` path hardcode (B4)
- Remove unused import in `ollama_client.py` (B6)

### P1 — Complete core pipeline
- Build `backend/translation/translator.py` with graceful fallback
- Build `backend/safety/checker.py`
- Upgrade `backend/graph/workflow.py` with safety nodes, translation node, logging
- Build `backend/services/pipeline.py` with `@st.cache_resource` singletons

### P2 — Application
- Build full multi-page Streamlit app
- Build frontend components
- Build market data module and demo CSV

### P3 — Testing and evaluation
- Comprehensive pytest suite
- Evaluation dataset and script

### P4 — Portfolio readiness
- Professional README
- Dockerfile
- Architecture diagram
- Voice integration (browser-side Web Speech API via Streamlit components)
