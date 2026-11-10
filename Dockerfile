# ============================================================
# KrishiSathi AI — Dockerfile
#
# Builds a containerized Streamlit application.
#
# IMPORTANT NOTES:
#   1. This container does NOT include Ollama.
#      You must configure OLLAMA_BASE_URL to point to a
#      reachable Ollama instance (host machine or cloud endpoint).
#
#   2. The ChromaDB vector database is NOT included by default.
#      Mount it as a volume or rebuild it inside the container.
#
#   3. The IndicTrans2 translation model is NOT downloaded here.
#      Set TRANSLATION_ENABLED=false unless you configure HF access.
#
# Build:
#   docker build -t krishisathi-ai .
#
# Run (with host Ollama on Windows/Mac):
#   docker run -p 8501:8501 \
#     -e OLLAMA_BASE_URL=http://host.docker.internal:11434 \
#     -v $(pwd)/data:/app/data \
#     krishisathi-ai
# ============================================================

FROM python:3.13-slim

# ---------------------------------------------------------------------------
# System dependencies
# ---------------------------------------------------------------------------
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    curl \
    && rm -rf /var/lib/apt/lists/*

# ---------------------------------------------------------------------------
# Working directory
# ---------------------------------------------------------------------------
WORKDIR /app

# ---------------------------------------------------------------------------
# Install Python dependencies first (layer caching)
# ---------------------------------------------------------------------------
COPY requirements.txt .
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir -r requirements.txt

# ---------------------------------------------------------------------------
# Copy application source
# ---------------------------------------------------------------------------
COPY . .

# Remove development-only files and local data
RUN rm -rf .venv .env .pytest_cache htmlcov \
    data/vector_db/* \
    data/processed/* \
    data/knowledge_base/

# ---------------------------------------------------------------------------
# Create data directories
# ---------------------------------------------------------------------------
RUN mkdir -p \
    data/knowledge_base/english \
    data/knowledge_base/kannada \
    data/processed \
    data/vector_db \
    data/market

# ---------------------------------------------------------------------------
# Environment variables (can be overridden at runtime)
# ---------------------------------------------------------------------------
ENV APP_ENV=production
ENV OLLAMA_BASE_URL=http://host.docker.internal:11434
ENV OLLAMA_MODEL=qwen3:1.7b
ENV OLLAMA_TIMEOUT=180
ENV TRANSLATION_ENABLED=false
ENV SAFETY_ENABLED=true
ENV LOG_LEVEL=INFO
ENV RETRIEVAL_TOP_K=5
ENV RETRIEVAL_MIN_SIMILARITY=0.5

# Streamlit configuration
ENV STREAMLIT_SERVER_PORT=8501
ENV STREAMLIT_SERVER_HEADLESS=true
ENV STREAMLIT_BROWSER_GATHER_USAGE_STATS=false

# ---------------------------------------------------------------------------
# Expose port
# ---------------------------------------------------------------------------
EXPOSE 8501

# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD curl -f http://localhost:8501/_stcore/health || exit 1

# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------
CMD ["streamlit", "run", "app.py", \
     "--server.port=8501", \
     "--server.address=0.0.0.0", \
     "--server.headless=true"]
