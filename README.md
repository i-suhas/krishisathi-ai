# Nela Atlas

Nela Atlas is a voice-first field assistant for Karnataka growers. Ask in English or Kannada about soil, water, and crops. The assistant looks up references, shows its evidence, and can use a live weather lookup or calculate irrigation volume.

The app runs with pretrained **Qwen3 0.6B** and multilingual **EmbeddingGemma** via Ollama, **Qdrant** for local vector storage, **FastAPI**, and a **React + TypeScript** interface. One web origin serves the workspace and its API. Ollama and Qdrant storage stay on the server. The default chat model fits a small CPU host. Set `ATLAS_CHAT_MODEL` to an installed larger model if your host can support it.

## Run with Docker Compose

```sh
docker compose -f compose.atlas.yml up --build
```

Open `http://localhost:3000`. The first start downloads the pretrained Ollama models and creates a local index from the bundled field guides. Subsequent starts reuse the model and vector volumes. CPU inference speed depends on the host. A headset or microphone is optional. The voice button uses the browser's speech recognition where supported, and a typed question works in every browser.

## Run from source

Install Python 3.11+, Node.js 22.12+ and [Ollama](https://ollama.com/download). Start Ollama, then run these commands from a clean checkout.

```sh
ollama pull qwen3:0.6b && ollama pull embeddinggemma:latest
npm --prefix web ci && npm --prefix web run build
python -m venv .venv && .venv/bin/pip install -r requirements-atlas.txt
.venv/bin/python -m uvicorn nela_atlas.main:app --host 0.0.0.0 --port 3000
```

For web development, run Vite with `npm --prefix web run dev` and start the API on port `8009`. The Vite development server proxies `/api` to that port.

## How it answers

```text
Question or reviewed voice transcript
  → input and language checks
  → multilingual embeddings → local Qdrant → ranked field-guide passages
  → read-only weather or irrigation calculator, when relevant
  → token-limited evidence and Qwen3 synthesis
  → answer, validated source IDs, tool results and token usage
```

The corpus is a curated starter set. See the source library to inspect its scope and follow the original sources. The assistant returns an insufficient-evidence status for out-of-scope questions and labels source excerpts when synthesis is unavailable. Validated intents can invoke a single Ollama function call. The app checks the proposed arguments before calling the weather or calculator tool.

The weather tool returns current conditions for Bengaluru, Mysuru, Mandya, Dharwad and Shivamogga. The irrigation calculator converts water depth and area to litres. Crop watering decisions still depend on the field and current conditions.

| API | Purpose |
| --- | --- |
| `GET /api/status` | Runtime health, model availability, and corpus size |
| `GET /api/sources` | Field-guide metadata |
| `POST /api/chat` | `question` and optional `language` (`en`, `kn`, or `auto`) |

## Configuration

| Setting | Default |
| --- | --- |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` |
| `ATLAS_CHAT_MODEL` | `qwen3:0.6b` |
| `ATLAS_EMBED_MODEL` | `embeddinggemma:latest` |
| `ATLAS_VECTOR_PATH` | `data/atlas-qdrant` |
| `ATLAS_CONTEXT_WINDOW` | `3072` tokens |
| `ATLAS_MAX_OUTPUT_TOKENS` | `128` tokens |
| `ATLAS_OLLAMA_THREADS` | `2` CPU threads per request |
| `ATLAS_MODEL_TIMEOUT` | `30` seconds per model request |
| `ATLAS_ENABLE_WEATHER` | `true` |

Keep the Ollama port private when hosting this app. Run one API worker per local Qdrant data directory so the process can hold the database lock. For shared hosting, put authentication and rate limits in front of the app and use persistent storage for the model and vector volumes.

## Evaluate

Run the checked-in cases against the running app. The runner reports answer status, expected source IDs, tool behaviour and observed latency. Model text varies by model version. Review source support and Kannada quality alongside the automated results.

```sh
.venv/bin/python scripts/evaluate_atlas.py --base-url http://127.0.0.1:3000
```

Run the deterministic backend checks with `python -m unittest nela_atlas.test_atlas`. The GitHub Actions workflow runs these checks, the frontend build, and Compose configuration validation.

The checked-in smoke suite passed 11 of 11 cases on the CPU preview with Qwen3 0.6B and EmbeddingGemma. All seven reference questions returned an expected source. Five used a generated answer and two displayed a grounded source excerpt after a model response. The arithmetic check triggered a native Ollama tool call. Warm-run HTTP latency across these 11 cases was 3.11 seconds at p50 and 14.34 seconds at p95.

The original Streamlit project is documented in [README.legacy.md](README.legacy.md).
