# 🌾 KrishiSathi AI

**Multilingual Agricultural Intelligence & Decision Support Platform**

[![Python](https://img.shields.io/badge/Python-3.13-blue?logo=python)](https://python.org)
[![Streamlit](https://img.shields.io/badge/Streamlit-1.67-red?logo=streamlit)](https://streamlit.io)
[![LangGraph](https://img.shields.io/badge/LangGraph-1.2-orange)](https://langchain-ai.github.io/langgraph/)
[![ChromaDB](https://img.shields.io/badge/ChromaDB-1.5-purple)](https://docs.trychroma.com)

> *Ask agricultural questions in English or Kannada — get evidence-grounded answers from a local knowledge base, with voice input support.*

---

## Try a Kannada retrieval example

Ask **“ಭತ್ತಕ್ಕೆ ನೀರು ಯಾವಾಗ ಕೊಡಬೇಕು?”** (When should paddy be watered?). Open the cited passage and check whether it actually answers the timing question. Try the English version against the same documents and compare the citations.

To contribute an evaluation case, include the question, its English meaning, the source document and page, and the passage you expect the retriever to find. If the documents do not answer the question, mark the expected result as “insufficient evidence.” Only share material you have permission to publish.

## Problem Statement

Farmers and agricultural practitioners face barriers accessing reliable agricultural information:
- Most technical resources are in English only
- Generic AI tools hallucinate agricultural facts
- No safety guardrails for pesticide/chemical questions

KrishiSathi AI addresses this with a **local-first, evidence-grounded** assistant that retrieves answers from real documents, translates to Kannada, and flags safety-sensitive questions.

---

## Features

| Feature | Status |
|---|---|
| English Q&A with source citations | ✅ |
| Kannada Q&A via multilingual retrieval | ✅ |
| Voice input (English + Kannada, Chrome/Edge) | ✅ |
| English → Kannada translation (IndicTrans2) | ✅ (requires HF access) |
| English fallback when translation unavailable | ✅ |
| Agricultural safety disclaimers | ✅ |
| Multi-page Streamlit UI | ✅ |
| Persistent chat history | ✅ |
| Market intelligence (demo data 2025–2026) | ✅ |
| Knowledge base browser | ✅ |

---

## Companion web app: Raitha Mitra (ರೈತ ಮಿತ್ರ)

[Raitha Mitra](apps/raitha-mitra/README.md) is a standalone, mobile-first Kannada/English farmer toolkit: a unified agricultural calculator, mandi watchlist and price charts, earnings and transport-cost comparisons, field notes, soil/weather tools and guided learning. It serves directly from static HTML/CSS/JavaScript, independently of the KrishiSathi RAG backend. Dated market observations remain available as a fallback; live prices depend on the external Mandi API.

```bash
cd apps/raitha-mitra
python -m http.server 8080
# Open http://localhost:8080
# Optional: npm test (Node.js 20+)
```

## Knowledge Base

The system is loaded with these agricultural documents:

| Document | Language | Topics |
|---|---|---|
| `Fundamental-Agriculture-Knowledge.pdf` | English | Agronomy, soil science, crop rotation, NPK, Green Revolution, irrigation, horticulture, plant pathology, animal husbandry |
| `water managment.pdf` | English | Paddy water requirements, irrigation methods, critical growth stages |
| `sahajakrishi.pdf` | Kannada | Natural/organic farming principles |
| `organic_farm.pdf` | Kannada | Organic farming practices |

---

## Architecture

```
User Question (English / Kannada / Voice)
      │
  Language Detection (Unicode U+0C80–U+0CFF)
      │
  Semantic Retrieval — multilingual-e5-small + ChromaDB
      │
  Evidence Validation (similarity threshold)
      │
  Safety Pre-Check (pesticide/dosage keywords)
      │
  English Answer Generation — Qwen3:1.7b via Ollama
  (always English — prevents hallucination)
      │
  Safety Post-Check (fabricated dose detection)
      │
  Kannada Translation — IndicTrans2 (when available)
  or bilingual note when unavailable
      │
  Citation Formatting + Safety Disclaimers
      │
  Streamlit UI
```

**LangGraph nodes:** validate_input → detect_language → retrieve_evidence → validate_evidence → check_safety → build_context → generate_answer → validate_answer → translate_if_needed → format_citations

---

## Technology Stack

| Component | Technology |
|---|---|
| App | Streamlit 1.67 |
| LLM | Ollama + Qwen3:1.7b (local) |
| Orchestration | LangGraph 1.2 |
| Embeddings | intfloat/multilingual-e5-small |
| Vector DB | ChromaDB 1.5 |
| PDF Extraction | PyMuPDF 2.1 |
| Translation | IndicTrans2 (ai4bharat, 200M) |
| Deep Learning | PyTorch 2.15 |
| Data | Pandas, NumPy |
| Testing | pytest 9.2 |

---

## Project Structure

```
krishisathi-ai/
├── app.py                        # Home + Streamlit entry point
├── requirements.txt
├── .env.example
│
├── pages/
│   ├── 1_🌾_Assistant.py        # AI chat with voice input
│   ├── 2_📈_Market.py           # Market prices (demo)
│   ├── 3_📚_Knowledge_Base.py   # Corpus browser
│   └── 4_ℹ️_About.py
│
├── backend/
│   ├── graph/workflow.py         # LangGraph 10-node pipeline
│   ├── rag/                      # PDF → chunks → embeddings → ChromaDB
│   ├── llm/ollama_client.py      # Ollama HTTP client
│   ├── translation/translator.py # IndicTrans2 + fallback
│   ├── safety/checker.py         # Keyword safety screening
│   ├── market/data.py            # Synthetic market data
│   └── services/pipeline.py      # @st.cache_resource singletons
│
├── config/settings.py            # All env-based configuration
├── tests/test_krishisathi.py     # 13 test classes, 39+ assertions
├── evaluation/
│   ├── eval_dataset.json         # 20 evaluation questions
│   └── evaluate.py               # Evaluation runner
│
└── data/
    ├── knowledge_base/english/   # English PDFs
    ├── knowledge_base/kannada/   # Kannada PDFs
    ├── processed/chunks.jsonl    # Pre-processed chunks
    ├── vector_db/                # ChromaDB
    └── market/demo_prices.csv    # 2025–2026 synthetic prices
```

---

## Installation (Windows PowerShell)

```powershell
# 1. Clone and enter project
git clone https://github.com/yourusername/krishisathi-ai.git
cd krishisathi-ai

# 2. Create virtual environment
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip

# 3. Install PyTorch (CPU) first
pip install torch --index-url https://download.pytorch.org/whl/cpu

# 4. Install remaining dependencies
pip install -r requirements.txt

# 5. Install IndicTransToolkit (not on PyPI)
pip install git+https://github.com/AI4Bharat/IndicTransToolkit.git

# 6. Copy environment config
Copy-Item .env.example .env
```

### Install Ollama

Download from [ollama.ai/download](https://ollama.ai/download), then:

```powershell
ollama pull qwen3:1.7b
```

---

## Environment Configuration

Edit `.env`:

```env
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=qwen3:1.7b

# Optional: for Kannada translation
TRANSLATION_ENABLED=true
HUGGINGFACE_TOKEN=hf_your_token_here

SAFETY_ENABLED=true
RETRIEVAL_TOP_K=5
RETRIEVAL_MIN_SIMILARITY=0.5
LOG_LEVEL=INFO
```

---

## Add New PDFs

```powershell
# Place PDFs in:
#   data/knowledge_base/english/   (English)
#   data/knowledge_base/kannada/   (Kannada)

python scripts/ingest_documents.py
python scripts/build_vector_store.py
```

---

## Run the Application

```powershell
.\.venv\Scripts\Activate.ps1
streamlit run app.py
```

Open **http://localhost:8501**

---

## Example Questions

**English:**
- What is the water requirement for paddy cultivation?
- What is the ideal NPK ratio for cereal crops?
- What is the Green Revolution and which crops benefited most?
- What is the difference between field capacity and wilting point?
- What are the main soil pH ranges in agriculture?
- How does drip irrigation save water?

**Kannada:**
- ಭತ್ತದ ಬೆಳೆಗೆ ನೀರಿನ ಅವಶ್ಯಕತೆ ಎಷ್ಟು?
- ಹಸಿರು ಕ್ರಾಂತಿ ಎಂದರೇನು?
- ಮಣ್ಣಿನ ಆರೋಗ್ಯವನ್ನು ಸಾವಯವ ವಿಧಾನದಲ್ಲಿ ಸುಧಾರಿಸುವುದು ಹೇಗೆ?

---

## Voice Input

The assistant supports voice input via the **Web Speech API**:

1. Select **English** or **ಕನ್ನಡ** from the dropdown
2. Click **🎤 Voice Input**
3. Speak clearly — partial transcript shows as you speak
4. The question auto-fills; click **Ask KrishiSathi AI**

> Requires Chrome or Edge. Allow microphone access when prompted.

---

## Translation Setup (Kannada)

IndicTrans2 requires Hugging Face access:

1. Create account at [huggingface.co](https://huggingface.co)
2. Request access: [ai4bharat/indictrans2-en-indic-dist-200M](https://huggingface.co/ai4bharat/indictrans2-en-indic-dist-200M)
3. Generate a [token](https://huggingface.co/settings/tokens)
4. Add to `.env`: `HUGGINGFACE_TOKEN=hf_your_token`

**Without a token:** Kannada questions get a bilingual note with the English answer. The app never attempts broken Kannada generation.

---

## Testing

```powershell
pytest tests/ -v
# With coverage:
pytest tests/ --cov=backend --cov=config -v
```

---

## Evaluation

```powershell
# Requires Ollama running + vector DB built
python evaluation/evaluate.py
```

20-question dataset covering water management, soil health, agronomy, safety checks, and out-of-scope rejection.

---

## Deploying to Streamlit Community Cloud

1. Push repo to GitHub (`.env`, `.venv`, PDFs, `vector_db/` are gitignored)
2. Go to [share.streamlit.io](https://share.streamlit.io)
3. Connect your repo, set main file: `app.py`
4. Add secrets (Settings → Secrets):
   ```toml
   TRANSLATION_ENABLED = "false"
   SAFETY_ENABLED = "true"
   LOG_LEVEL = "WARNING"
   ```
5. **Important:** Streamlit Cloud cannot reach your local Ollama.
   - For a live demo, configure a hosted LLM endpoint (e.g., Groq, Together AI)
   - For a portfolio demo without generation, the Market and Knowledge Base pages work fully without Ollama

---

## Limitations

1. **Ollama is local** — full AI features require a running local Ollama instance
2. **IndicTrans2 is gated** — Kannada translation requires HF authorization
3. **Market data is synthetic** — not connected to real mandi prices
4. **Qwen3:1.7b** — small model; answers improve significantly with larger models

---

## Responsible AI

KrishiSathi AI is a **decision-support prototype**.
- Never follow chemical/dosage recommendations without consulting a qualified agronomist
- Always verify recommendations with your local **Krishi Vigyan Kendra (KVK)**
- Not a replacement for government agricultural advisories

---

## License

MIT License
