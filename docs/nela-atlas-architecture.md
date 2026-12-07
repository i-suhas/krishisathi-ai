# NelaNudi technology and architecture

NelaNudi is an English and Kannada field-reference workspace for Karnataka. It combines a curated agricultural library, user-uploaded documents, a Soil Health Card Reader, cited Field Briefs, mandi prices, city weather and wildlife reports. The language model can select passages for chat, while the application verifies the evidence and controls the text, citations and tool results that reach the screen.

## Technology stack

| Layer | Technology | What it does |
| --- | --- | --- |
| Web interface | React 19, TypeScript, Vite, CSS, Lucide | Renders the chat, evidence, Field Brief, market and upload views. Vite serves development assets and builds the static production bundle. |
| Voice input | Web Speech API | Fills the question field with a transcript in `en-IN` or `kn-IN` on supported browsers. The user can review and edit it before sending. |
| API | Python, FastAPI, Pydantic, Uvicorn, HTTPX | Validates input, routes requests, retrieves evidence and calls the model or public data services. FastAPI also serves the production web bundle. |
| Local inference | Ollama, Qwen3 0.6B, EmbeddingGemma | Qwen3 selects bounded evidence IDs and can propose calculator or weather calls. EmbeddingGemma maps queries and reference passages to multilingual vectors. Both models are pretrained. |
| Reference storage | Curated JSON, embedded Qdrant | JSON is the source of truth for the public notes. Qdrant stores the vector index and finds nearby passages using cosine similarity. |
| User library | SQLite, `python-multipart`, `pypdf` | Accepts multipart uploads, extracts text from supported files and stores source chunks for the requesting browser library. |
| External data | AGMARKNET, Open-Meteo | Supplies published mandi wholesale prices and current city-level weather estimates. |
| Build and checks | Docker Compose, GitHub Actions, Python `unittest`, HTTP evaluation | Starts the application with a separate inference service, validates the build and tests API behaviour with known answers and adversarial requests. |

## System diagram

```mermaid
flowchart LR
    Web[React workspace] -->|Question or reviewed transcript| API[FastAPI]
    Web -->|Manage documents| LibraryAPI[Upload API]
    LibraryAPI -->|New file| Parse[Text extraction and chunking]
    Parse --> Private[(Browser-scoped SQLite library)]
    LibraryAPI <-->|List or delete| Private
    API --> Route[Language and request scope]
    Route -->|Reference lookup| Search[Hybrid retrieval and evidence check]
    Public[(Curated JSON)] --> Search
    Qdrant[(Curated Qdrant index)] --> Search
    Private -->|Requesting library only| Search
    Search <-->|Embeddings and evidence IDs| Ollama[Ollama with EmbeddingGemma and Qwen3]
    Search --> Render[Exact passages with source references]
    Route -->|Field Brief| Brief[Reviewed field checklist]
    Route -->|Current conditions| Weather[Open-Meteo]
    Route -->|Wholesale reports| Mandi[AGMARKNET]
    Route -->|Explicit arithmetic| Calc[Bounded Python calculator]
    Render --> Web
    Brief --> Web
    Weather --> Web
    Mandi --> Web
    Calc --> Web
```

Ordinary reference questions search the curated library first. If curated evidence does not cover the question, the app can look in the requesting browser's uploads. Selecting a document or asking explicitly about an upload searches that private scope directly.

## How a reference answer works

1. **Capture the question.** React sends typed text or a reviewed voice transcript to `POST /api/chat`. The caller can choose English or Kannada explicitly. Auto mode checks for Kannada characters. Browser speech recognition depends on browser support and microphone permission, and some browsers use a remote speech service. Atlas's API receives text from this flow.
2. **Check the scope.** The server checks for an explicit tool request and screens for requests such as chemical application rates, instructions that attempt to override the assistant, and field-specific decisions the evidence cannot support. When the crop, place, timing or measurements matter, the response can explain what is missing.
3. **Find candidate passages.** The curated-library search combines EmbeddingGemma similarity from Qdrant with word overlap and language preference. This helps rank material even when a user uses different terms from a guide. A second check requires the selected evidence to cover the meaningful parts of the question. This check matters because a high similarity score can come from a shared crop name even when the user asked about a different stage, location or outcome.
4. **Let the model choose from a bounded set.** Ollama gives Qwen3 a short list of evidence statements. The model returns IDs under a JSON schema. The API verifies the returned IDs and their evidentiary coverage. A reviewed sentence can serve as an extractive fallback where the server's evidence check supports it. A partial match can lead to an abstention or a clarifying question.
5. **Render the evidence and its provenance.** The server assembles the answer from exact stored sentences and attaches their source IDs, titles, links and page numbers where available. The response also reports the answer mode and server-observed latency, and includes token counts when Ollama supplies them.

For example, a Soil Health Card question can return a cited note about the nutrients and soil properties the card records. Adding a question about current fertilizer prices requires separate evidence. The assistant can decline the combined request if the selected reference cannot support both parts.

The checked-in public library contains 18 original English and Kannada notes across nine references. They cover soil testing, drip systems, paddy water, ragi soil, compost, soil cover, irrigation planning, local agricultural extension and IMD bulletins. A collection revision is calculated from the curated notes and embedding model. The app can reuse an existing Qdrant collection for that revision and can still apply text matching when vector search is unavailable. [Curated source notes](../nela_atlas/knowledge.json), [Retrieval and model client](../nela_atlas/engine.py), [Evidence checks](../nela_atlas/grounding.py)

## User library and document lifecycle

1. **Upload.** Open **Source Library → Add resource** and choose a PDF, TXT or Markdown file. The browser sends multipart form data to `POST /api/uploads`, with an optional title and language preference. `pypdf` reads selectable text from PDFs and retains page numbers. Text and Markdown use UTF-8. Each library can hold up to ten files, with a limit of 5 MiB and 100,000 extracted characters per file and 30 pages per PDF.
2. **Store.** The server retains extracted chunks and source metadata in SQLite and releases the original file after processing. The browser keeps a random UUIDv4 in local storage and sends it in `X-Atlas-Library`. SQLite records use a SHA-256 hash of the token as the owner key. A file-content digest allows the server to detect repeat uploads within the same library.
3. **Search.** Choose **Ask about this file** to narrow chat to one document through `document_id`. Set the assistant to the language of the passage you want to look up. Text matching shortlists up to eight relevant chunks in that language. When embeddings are available, EmbeddingGemma reranks that shortlist through a temporary in-memory Qdrant collection. Text that matches known embedded instruction patterns is excluded from evidence. One chunk must contain enough evidence to support the answer. A direct request to summarize one document returns up to four cited excerpts. Upload-derived citations identify the document and PDF page where available and label the file as user-provided. These excerpts establish what the uploaded document says. The source's accuracy depends on whoever created it.
4. **Delete.** `GET /api/uploads` lists the current library. `DELETE /api/uploads/{id}` removes a document and its searchable chunks from that library. Excerpts previously copied or saved remain with those copies.

The browser library token acts as a capability. Anyone with the token can use that library. Access depends on that browser profile retaining the token for the app's origin. The SQLite database holds extracted text in plaintext on the server. `ATLAS_UPLOAD_DB` sets the database path and defaults to `data/atlas-uploads.sqlite3` when running from source. Compose stores it in the dedicated `uploads` volume. Use HTTPS, protect the database and its backups, and add account authentication and rate limits before deploying for multiple unrelated users. With the default local or container Ollama endpoint, the machine hosting Atlas is the trust boundary for private text and embeddings. Private vectors live in request memory. The persistent Qdrant collection holds the public notes. [Ingestion and storage](../nela_atlas/uploads.py), [Private retrieval](../nela_atlas/document_rag.py)

## Field Brief, weather and market data

| Feature | Data path | How to read the result |
| --- | --- | --- |
| Field Brief | FastAPI returns reviewed checklist statements for paddy water, ragi soil, drip systems, soil testing or compost. A chosen city can add weather. | Each step has a source. Weather is displayed separately from agricultural evidence. |
| Current weather | HTTPX sends a supported city's coordinates to Open-Meteo and returns current temperature, precipitation, wind and the provider timestamp. | This is a city-level estimate for the displayed time. An ambiguous city, forecast or historical request triggers a clarification. |
| Market Prices | HTTPX requests Karnataka reports from AGMARKNET and validates the reported market, commodity, date and price unit. It looks back up to five India-local dates for a matching report. | The figure is a reported weighted modal wholesale price in INR per quintal (100 kg). The report date describes the price, and the check time records retrieval. Reports older than two days are marked as older, and missing min/max or variety fields remain absent. |
| Calculator | Python validates a restricted arithmetic expression and evaluates it. An explicit water depth and area conversion computes litres using `depth_mm × area_m²`. | The result applies to the supplied inputs. Choosing an irrigation amount for a specific field requires field measurements and local guidance. |

The model can propose one allowed calculator or weather invocation and the API validates its arguments. Those tools also have an explicit routing path when Ollama is unavailable. Market prices and Field Brief rows come directly from their data sources. [Field Brief implementation](../nela_atlas/field_brief.py), [Weather and calculator tools](../nela_atlas/tools.py), [Market integration](../nela_atlas/market.py), [Official AGMARKNET](https://agmarknet.gov.in/), [Open-Meteo API](https://open-meteo.com/en/docs)

## Soil card and wildlife workflows

The Soil Health Card Reader uses the same private upload catalog as document chat. It extracts six measured fields from the card's stored text and pairs each result with its exact excerpt and PDF page when available. It preserves the card's units, skips reference ranges, and flags conflicting readings for review. The reader uses deterministic parsing independently of Ollama. [Soil Card Reader](../nela_atlas/soil_card.py)

Wildlife reports use a one-time browser location only when requested. A nearby landmark also works. FastAPI validates the report and constructs a draft with the reported animal, location, and optional notes. The user can review the draft and send it in the Karnataka Forest Department's official WhatsApp conversation, call 1926, or paste it into the department's grievance form. The official portal handles registration and tracking. NelaNudi keeps location data out of the upload database and formats the map link from the supplied coordinates. [Wildlife report implementation](../nela_atlas/wildlife.py) · [Official helpline portal](https://kfd1926helpline.in/) · [Emergency response service](https://www.mha.gov.in/en/commoncontent/emergency-response-support-system-erss)

## Run and verify

Run the packaged stack from the repository root. Compose starts Ollama, pulls the two pretrained models and serves the FastAPI and React app on port `3000`. The frontend builds with Node.js 22 and runs as static files inside the Python 3.12 application image.

```sh
docker compose -f compose.atlas.yml up --build
```

Open `http://localhost:3000`. The API schema is available at `/docs`. Use `GET /api/status` to inspect model availability and public index readiness. The app initializes the public vector index on the first vector lookup that needs it. For a source checkout with a local Ollama process, follow the source setup instructions. During frontend development, Vite forwards `/api` requests to the FastAPI process on port `8009`. [Source setup](../README.md#run-from-source), [Compose configuration](../compose.atlas.yml)

```sh
python -m unittest discover -s nela_atlas -t . -p 'test_*.py'
npm --prefix web run build
python scripts/evaluate_atlas.py --base-url http://127.0.0.1:3000
```

Add `--include-live` to the evaluator command to check the external weather service. The runner verifies exact stored sentences and matching citations, English and Kannada responses, positive and negative query cases, clarifying questions, tools and response latency. Regression fixtures include a fixed ragi-watering schedule, a future-weather request and an incorrectly attributed citation. GitHub Actions runs offline Python tests, the TypeScript/Vite build and Compose configuration validation. [HTTP evaluation fixtures](../nela_atlas/eval_cases.json), [CI workflow](../.github/workflows/nela-atlas.yml)

## Design trade-offs

- **Evidence coverage.** The exact-text approach makes it possible to inspect each displayed claim. It can still select an incomplete passage or abstain when the wording is unfamiliar. Small, reviewed passages make the scope easier to test. They also limit the subjects the assistant can cover.
- **Deployment.** Embedded Qdrant suits the small public library and keeps the runtime simple. Run one API worker per on-disk Qdrant directory. Ollama's default context is 3,072 tokens and the selector receives a limited evidence set. Serialized inference keeps concurrent work bounded on small CPU hosts, where latency depends on load and whether the models are warm.
- **External data.** Prices depend on a mandi posting a report, and current weather depends on an available provider estimate for a supported city. Keeping the sources and timestamps visible lets the reader judge whether a result is relevant to the field decision.
- **User files.** The upload system extracts existing text. A scanned PDF requires OCR before upload. Treat shared deployments, database backups and copied excerpts as separate places where sensitive data may exist.
