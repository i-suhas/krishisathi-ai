# NelaNudi

NelaNudi is a voice-first field assistant for Karnataka growers. Ask in English or Kannada about soil, water, and crops. Each reference answer shows the exact library notes behind it. Read an uploaded **Soil Health Card**, check official mandi prices, build a **Field Brief**, or prepare a wildlife sighting for the Karnataka Forest Department.

The app runs with pretrained **Qwen3 0.6B** and multilingual **EmbeddingGemma** via Ollama, **Qdrant** for local vector storage, **FastAPI**, and a **React + TypeScript** interface. One web origin serves the workspace and its API. Ollama and Qdrant storage stay on the server. The default chat model fits a small CPU host. Set `ATLAS_CHAT_MODEL` to an installed larger model if your host can support it.

See the [technology stack and architecture](docs/nela-atlas-architecture.md) for the frontend, both retrieval paths, data sources, deployment and evaluation.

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
  → validate request scope and language
  → run an explicit market price lookup, weather lookup or unit calculation when requested
  → multilingual embeddings → local Qdrant → ranked reference notes
  → require matching evidence for the substance of the question
  → let Qwen3 select evidence IDs from the candidates
  → render exact reference sentences and a source link for each claim
```

The corpus contains reviewed summaries of agricultural guides. The assistant abstains when those notes leave part of the question unsupported, and offers a follow-up where useful. For example, a Soil Health Card reference supports which soil properties a card reports. A question about fertilizer prices needs a different source. Field-specific treatment or irrigation schedules need local measurements and advice.

Field Briefs cover paddy water, ragi soil, drip systems, soil testing and compost. The checklist comes directly from the library and can be copied with its references. An optional weather estimate for one supported city displays separately from the agricultural evidence, with its own source and timestamp.

The weather tool returns a current estimate for Bengaluru, Mysuru, Mandya, Dharwad or Shivamogga. The irrigation calculator converts a given water depth and area to litres when asked. The app validates tool arguments before execution.

## Add a resource

Open **Source Library → Add resource** to upload a text-based PDF, UTF-8 text file or Markdown file. Use **Ask about this file** to scope your next questions to that file. The assistant searches its extracted text and returns exact supporting passages with the document title and PDF page, when available. Ask in the language of the passage. A document-focused price question uses the figure from the file.

Each browser can add up to ten files. The app accepts up to 5 MiB, 30 PDF pages and 100,000 extracted characters per file. Image-only scans need a text layer. Uploads belong to the current browser's library. SQLite stores extracted text and metadata, and **Remove** deletes the resource and its searchable text.

## Soil Health Card Reader

Upload a Soil Health Card with selectable text in **Source Library**, then choose **Read soil card**. The reader lists the pH, electrical conductivity, organic carbon, nitrogen, phosphorus and potassium values it can match to a reported measurement, along with its units and source excerpt. PDF excerpts show their page number. Missing entries and conflicting readings remain separate for review. Use a text-based PDF or export scanned cards with a text layer first.

## Wildlife report

Choose the animal you saw, including **Elephant (ಆನೆ)**, leopard, cheetah, bear, or uncertain. Add a landmark or tap **Use my location** to include a one-time GPS reading, then review the report. Open the prefilled WhatsApp conversation and tap **Send** there to share the report with the department. You can also call **1926**, or copy the text into **Register Grievance** in the official portal and complete its mobile verification. The portal issues its own tracking reference. The app prepares the draft in memory and leaves the sending action to you. [Karnataka Forest Department](https://aranya.gov.in/aranyacms/English/Home.aspx) · [Official helpline and grievance portal](https://kfd1926helpline.in/)

## Market Prices

Open **Market Prices**, choose a commodity and optionally narrow to a Karnataka district and reporting mandi. The app fetches public daily AGMARKNET reports without credentials. Each row shows the market, **report date**, and published **weighted modal wholesale price in ₹ per quintal (100 kg)**. The check timestamp records when the report was retrieved. The lookup searches the five most recent India-local dates for the latest matching report, so the quote may be from an earlier day. Minimum, maximum and variety values appear only when the feed supplies them.

You can also ask the assistant for a supported crop and district, such as “What is the latest tomato price in Kolar?” The price tool uses the provider response directly and shows when a report is missing or the feed is unavailable.

| API | Purpose |
| --- | --- |
| `GET /api/status` | Runtime health, model availability, and corpus size |
| `GET /api/sources` | Field-guide metadata |
| `GET /api/uploads` | List resources for the browser library in `X-Atlas-Library` |
| `POST /api/uploads` | Upload multipart `file`, with optional `title` and `language`, using the same header |
| `DELETE /api/uploads/{id}` | Remove a resource from that browser library |
| `GET /api/soil-cards/{document_id}` | Extract cited Soil Health Card readings from a resource in that browser library |
| `GET /api/wildlife/contact` | Official forest helpline, portal and WhatsApp link |
| `POST /api/wildlife/report` | Prepare a wildlife sighting draft and prefilled official WhatsApp link |
| `GET /api/market-options` | AGMARKNET commodity names and Karnataka districts |
| `GET /api/market-prices` | `commodity` and optional `district` |
| `POST /api/chat` | `question`, optional `language`, and optional `document_id` scoped by `X-Atlas-Library` |
| `POST /api/field-brief` | `topic`, optional `city`, and `language` (`en` or `kn`) |

## Configuration

| Setting | Default |
| --- | --- |
| `OLLAMA_BASE_URL` | `http://127.0.0.1:11434` |
| `ATLAS_CHAT_MODEL` | `qwen3:0.6b` |
| `ATLAS_EMBED_MODEL` | `embeddinggemma:latest` |
| `ATLAS_VECTOR_PATH` | `data/atlas-qdrant` |
| `ATLAS_UPLOAD_DB` | `data/atlas-uploads.sqlite3` |
| `ATLAS_CONTEXT_WINDOW` | `3072` tokens |
| `ATLAS_MAX_OUTPUT_TOKENS` | `128` tokens |
| `ATLAS_OLLAMA_THREADS` | `2` CPU threads per request |
| `ATLAS_MODEL_TIMEOUT` | `30` seconds per model request |
| `ATLAS_ENABLE_WEATHER` | `true` |

Keep the Ollama port private when hosting this app. Run one API worker per local Qdrant data directory so the process can hold the database lock. For shared hosting, put authentication and rate limits in front of the app and use persistent storage for the model, vector index and upload database.

## Evaluate

Run the checked-in cases against the running app. The runner checks exact claim text and attribution, expected abstentions, Kannada output, tool behaviour and observed latency. The small benchmark measures these cases against the bundled library.

```sh
.venv/bin/python scripts/evaluate_atlas.py --base-url http://127.0.0.1:3000
```

Add `--include-live` to check the external weather tool. A live CPU run passed all 39 cases with this flag, including four questions that previously returned unsupported answers, 12 reference questions, and two Field Briefs. The suite matched all 14 expected source attributions across the reference and brief cases.

The GitHub Actions workflow runs the deterministic backend checks, the frontend build, and Compose configuration validation. The workflow lists the [backend test modules](.github/workflows/nela-atlas.yml).

The original Streamlit project is documented in [README.legacy.md](README.legacy.md).
