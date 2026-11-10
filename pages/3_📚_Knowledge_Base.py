"""
KrishiSathi AI — Knowledge Base Page

Displays information about indexed documents, corpus statistics,
and allows users to inspect available sources.
"""

import streamlit as st

st.set_page_config(
    page_title="Knowledge Base — KrishiSathi AI",
    page_icon="📚",
    layout="wide",
)

st.title("📚 Knowledge Base")
st.caption("Agricultural documents indexed in the KrishiSathi knowledge base")

# ---------------------------------------------------------------------------
# Load corpus stats
# ---------------------------------------------------------------------------
@st.cache_data(ttl=300)
def get_corpus_stats():
    """Return stats about the knowledge base."""
    from config.settings import settings
    from backend.rag.vector_store import VectorStore
    import json
    from pathlib import Path

    # VectorDB stats
    try:
        vs = VectorStore(
            persist_directory=str(settings.vector_db_dir),
            collection_name=settings.collection_name,
        )
        total_chunks = vs.count()
    except Exception:
        total_chunks = 0

    # Chunks JSONL stats
    chunks_path = settings.chunks_path
    language_counts: dict = {}
    source_counts: dict = {}
    total_jsonl = 0

    if chunks_path.exists():
        try:
            with chunks_path.open("r", encoding="utf-8") as f:
                for line in f:
                    if not line.strip():
                        continue
                    try:
                        chunk = json.loads(line)
                        total_jsonl += 1
                        lang = chunk.get("metadata", {}).get("language", "unknown")
                        src = chunk.get("metadata", {}).get("source", "unknown")
                        language_counts[lang] = language_counts.get(lang, 0) + 1
                        source_counts[src] = source_counts.get(src, 0) + 1
                    except Exception:
                        pass
        except Exception:
            pass

    # PDF files
    kb_dir = settings.knowledge_base_dir
    pdf_files = []
    if kb_dir.exists():
        for lang_dir in kb_dir.iterdir():
            if lang_dir.is_dir():
                for pdf in lang_dir.glob("*.pdf"):
                    pdf_files.append({
                        "filename": pdf.name,
                        "language": lang_dir.name.capitalize(),
                        "size_kb": round(pdf.stat().st_size / 1024, 1),
                    })

    return {
        "total_chunks": total_chunks,
        "total_jsonl": total_jsonl,
        "language_counts": language_counts,
        "source_counts": source_counts,
        "pdf_files": pdf_files,
    }


try:
    stats = get_corpus_stats()
    stats_ok = True
except Exception as exc:
    st.error(f"Could not load knowledge base stats: {exc}")
    stats_ok = False

if not stats_ok:
    st.stop()

# ---------------------------------------------------------------------------
# Metrics row
# ---------------------------------------------------------------------------
mcol1, mcol2, mcol3, mcol4 = st.columns(4)
with mcol1:
    st.metric("Total Chunks", f"{stats['total_chunks']:,}")
with mcol2:
    st.metric("Source Documents", str(len(stats["pdf_files"])))
with mcol3:
    en_count = stats["language_counts"].get("english", 0)
    st.metric("English Chunks", f"{en_count:,}")
with mcol4:
    kn_count = stats["language_counts"].get("kannada", 0)
    st.metric("Kannada Chunks", f"{kn_count:,}")

st.divider()

# ---------------------------------------------------------------------------
# Source documents
# ---------------------------------------------------------------------------
st.subheader("📄 Source Documents")

if stats["pdf_files"]:
    for pdf in sorted(stats["pdf_files"], key=lambda x: x["language"]):
        with st.expander(
            f"📄 {pdf['filename']} ({pdf['language']}) — {pdf['size_kb']} KB",
            expanded=False,
        ):
            st.markdown(
                f"""
                | Property | Value |
                |---|---|
                | File | `{pdf['filename']}` |
                | Language | {pdf['language']} |
                | File size | {pdf['size_kb']} KB |
                | Chunks indexed | {stats['source_counts'].get(pdf['filename'], 'N/A')} |
                """
            )
            # Note: we intentionally do NOT display the full filesystem path.
            st.caption("ℹ️ Document paths are not exposed for privacy.")
else:
    st.info("No documents found in the knowledge base directory.")

# ---------------------------------------------------------------------------
# Language breakdown
# ---------------------------------------------------------------------------
st.divider()
st.subheader("🌐 Language Distribution")

if stats["language_counts"]:
    import pandas as pd
    lang_df = pd.DataFrame(
        [
            {"Language": k.capitalize(), "Chunks": v}
            for k, v in stats["language_counts"].items()
        ]
    )
    st.bar_chart(lang_df.set_index("Language"), use_container_width=True)
else:
    st.info("No language data available.")

# ---------------------------------------------------------------------------
# Corpus coverage
# ---------------------------------------------------------------------------
st.divider()
st.subheader("📋 Knowledge Coverage")
st.markdown(
    """
    The current knowledge base contains agricultural documents covering:

    **English documents:**
    - Water management practices for paddy cultivation (NCERT/ICAR material)
    - Paddy farming fundamentals

    **Kannada documents (ಕನ್ನಡ ದಾಖಲೆಗಳು):**
    - Sahaja Krishi — Natural/organic farming practices
    - Organic farming principles

    **Retrieval approach:**
    - Multilingual embeddings (intfloat/multilingual-e5-small) allow Kannada questions
      to retrieve relevant English documents through semantic similarity
    - The LLM then translates the evidence-grounded English answer to Kannada

    **Expanding the knowledge base:**
    ```powershell
    # Add new PDFs to data/knowledge_base/english/ or data/knowledge_base/kannada/
    # Then re-ingest and rebuild:
    python scripts/ingest_documents.py
    python scripts/build_vector_store.py
    ```
    """
)

# ---------------------------------------------------------------------------
# Technical details
# ---------------------------------------------------------------------------
with st.expander("⚙️ Technical Configuration", expanded=False):
    from config.settings import settings
    st.markdown(
        f"""
        | Setting | Value |
        |---|---|
        | Embedding model | `{settings.embedding_model}` |
        | Embedding device | `{settings.embedding_device}` |
        | ChromaDB collection | `{settings.collection_name}` |
        | Chunk size | ~1200 characters |
        | Chunk overlap | ~200 characters |
        | Similarity metric | Cosine |
        | Min similarity threshold | {settings.retrieval_min_similarity} |
        | Top-K retrieval | {settings.retrieval_top_k} |
        """
    )
