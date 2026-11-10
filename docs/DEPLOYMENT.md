# KrishiSathi AI — Deployment Guide

This guide covers how to deploy KrishiSathi AI in different environments.

---

## 1. Local Development (Windows — Full Stack)

This is the primary mode where all features are available.

```powershell
# Activate venv
.\.venv\Scripts\Activate.ps1

# Start Ollama (if not running as a system service)
ollama serve

# In a separate terminal, start the app
streamlit run app.py
```

Open: **http://localhost:8501**

All features available:
- Full RAG pipeline (ChromaDB + embeddings)
- Qwen3:1.7b via local Ollama
- Kannada translation (if HUGGINGFACE_TOKEN is configured)
- Safety checks

---

## 2. Streamlit Community Cloud

Streamlit Community Cloud supports free deployment of Streamlit apps from GitHub.

**Key limitation:** Streamlit Cloud cannot reach your local Ollama instance.
The LLM generation node will fail unless you configure a hosted LLM endpoint.

### Option A: Use a hosted Ollama API (Recommended for demos)

Services like [Groq](https://groq.com) provide OpenAI-compatible APIs with
fast inference. You can use them with a minimal adapter:

```python
# In .env on Streamlit Cloud (via Secrets):
OLLAMA_BASE_URL=https://api.groq.com/openai/v1
OLLAMA_MODEL=llama3-8b-8192
```

However, the current `OllamaClient` uses the native Ollama `/api/chat` endpoint.
To use Groq or similar, you would need to update `OllamaClient` to use OpenAI
compatible format, or use `langchain-groq`.

### Option B: Demo mode (no LLM generation)

For portfolio demonstration without a live LLM, modify the assistant page to
show pre-recorded example answers when Ollama is unavailable.

### Steps to deploy on Streamlit Cloud

1. Push your repository to GitHub (without `.env`, `.venv`, large PDFs, ChromaDB)
2. Go to [share.streamlit.io](https://share.streamlit.io)
3. Connect your GitHub repository
4. Set the main file: `app.py`
5. Add secrets in the Streamlit Cloud dashboard (equivalent to `.env`):
   ```toml
   OLLAMA_BASE_URL = "your-hosted-ollama-url"
   OLLAMA_MODEL = "your-model"
   TRANSLATION_ENABLED = "false"
   ```
6. The vector database needs to be rebuilt or bundled.
   For small knowledge bases, include `data/processed/chunks.jsonl` in Git
   and add a startup script that rebuilds the vector DB.

**What works on Streamlit Cloud:**
- Market Intelligence page (synthetic data, no LLM needed)
- Knowledge Base page (if chunks.jsonl is committed)
- Home page

**What requires a hosted LLM:**
- AI Assistant page (answer generation)

---

## 3. Hugging Face Spaces

Hugging Face Spaces supports Streamlit apps and has GPU options.

```
├── app.py
├── requirements.txt
└── packages.txt  (for system packages if needed)
```

### Steps

1. Create a new Space at [huggingface.co/spaces](https://huggingface.co/spaces)
2. Select **Streamlit** as the SDK
3. Upload or connect your GitHub repository
4. Set environment variables in the Space Settings
5. Add `HUGGINGFACE_TOKEN` as a secret (for IndicTrans2 access)

### Considerations

- HF Spaces CPU tier: Limited RAM (~16GB). Embedding model will work.
  Qwen3 inference will be slow without GPU.
- HF Spaces T4 GPU tier: Can run Qwen3 locally using `llama.cpp` or vLLM.
  Requires a different inference setup than the current Ollama-based client.
- The ChromaDB vector database must be bundled or rebuilt at startup.

**Realistic deployment for HF Spaces:**
1. Use a hosted API for LLM inference (inference providers on HF)
2. Bundle a small pre-built ChromaDB in the repo (for small knowledge bases)
3. Set `TRANSLATION_ENABLED=true` with your HF token for full Kannada support

---

## 4. Local Network Sharing (For demos to colleagues)

To share your locally running app on your LAN:

```powershell
streamlit run app.py --server.address 0.0.0.0 --server.port 8501
```

Your colleagues on the same network can access it at `http://<your-ip>:8501`.

Ollama must also be accessible. By default Ollama binds to `localhost`.
To expose it on the LAN:

```powershell
# Set OLLAMA_HOST before starting Ollama
$env:OLLAMA_HOST = "0.0.0.0:11434"
ollama serve
```

> **Security note:** Only do this on a trusted private network.
> Do not expose Ollama to the public internet.

---

## 5. Streamlit Tunnel (Temporary public URL)

For quick demos without full deployment:

```powershell
streamlit run app.py
```

Streamlit will offer a "Network URL" and a tunnel option.
You can also use [ngrok](https://ngrok.com) for a temporary public URL:

```powershell
# Install ngrok, then:
ngrok http 8501
```

This gives you a public HTTPS URL that tunnels to your local app.
Useful for portfolio demonstrations.

---

## 6. What to Commit to GitHub

### INCLUDE in repository:
```
app.py
pages/
backend/
config/
scripts/
tests/
evaluation/eval_dataset.json
evaluation/evaluate.py
data/market/demo_prices.csv
requirements.txt
requirements-dev.txt
.env.example
.gitignore
README.md
docs/PROJECT_AUDIT.md
.streamlit/config.toml
```

### DO NOT COMMIT:
```
.env                          # Contains secrets/tokens
.venv/                        # Virtual environment
data/knowledge_base/*.pdf     # May contain licensed documents
data/processed/chunks.jsonl   # Can be regenerated
data/vector_db/               # Large binary, can be rebuilt
evaluation/eval_results.json  # Contains prompt/response data
*.safetensors / *.bin         # Model weights
```

---

## 7. Environment Variables Reference

| Variable | Default | Required | Notes |
|---|---|---|---|
| `OLLAMA_BASE_URL` | `http://localhost:11434` | Local only | URL of Ollama instance |
| `OLLAMA_MODEL` | `qwen3:1.7b` | Yes | Model pulled via `ollama pull` |
| `OLLAMA_TIMEOUT` | `180` | No | Request timeout in seconds |
| `TRANSLATION_ENABLED` | `true` | No | Set `false` for English-only mode |
| `HUGGINGFACE_TOKEN` | `` | For translation | HF token for IndicTrans2 access |
| `SAFETY_ENABLED` | `true` | No | Agricultural safety checks |
| `RETRIEVAL_TOP_K` | `5` | No | Number of documents to retrieve |
| `RETRIEVAL_MIN_SIMILARITY` | `0.5` | No | Minimum cosine similarity threshold |
| `LOG_LEVEL` | `INFO` | No | Python logging level |

---

## 8. Rebuilding the Knowledge Base

After adding new PDFs:

```powershell
# 1. Activate environment
.\.venv\Scripts\Activate.ps1

# 2. Place new PDFs in:
#    data/knowledge_base/english/   (for English PDFs)
#    data/knowledge_base/kannada/   (for Kannada PDFs)

# 3. Re-run ingestion
python scripts/ingest_documents.py

# 4. Rebuild vector database
python scripts/build_vector_store.py

# 5. Restart the app
streamlit run app.py
```

---

## Portfolio / Resume Presentation

For sharing this project in interviews or on your portfolio:

1. **GitHub**: Push the repo (without secrets/PDFs), ensure README renders correctly
2. **Demo video**: Record a screen capture showing:
   - English question with source citations
   - Kannada question with multilingual retrieval
   - Safety check triggering a disclaimer
   - Market intelligence charts
3. **ngrok tunnel**: Use for live demo during interviews
4. **Streamlit Cloud**: Deploy with demo/offline mode for always-on access

The system demonstrates:
- End-to-end RAG pipeline with real documents
- Multilingual NLP (embedding + translation architecture)
- LangGraph workflow orchestration
- Agricultural safety reasoning
- Professional Streamlit application
- Comprehensive testing methodology
