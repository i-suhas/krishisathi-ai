"""
KrishiSathi AI — About Page
"""

import streamlit as st

st.set_page_config(
    page_title="About — KrishiSathi AI",
    page_icon="ℹ️",
    layout="wide",
)

from config.settings import settings

st.title("ℹ️ About KrishiSathi AI")

# ---------------------------------------------------------------------------
# Project description
# ---------------------------------------------------------------------------
st.markdown(
    """
    ## 🌾 Project Overview

    **KrishiSathi AI** (ಕೃಷಿ ಸಹಾಯಕ AI) is an open-source multilingual agricultural
    intelligence platform designed to help Indian farmers and agricultural practitioners
    access reliable, evidence-grounded agricultural information in English and Kannada.

    ### Problem Statement

    Farmers in Karnataka and across India often face barriers in accessing quality
    agricultural information:
    - Most technical agricultural resources are in English
    - Language barriers prevent non-English-speaking farmers from accessing evidence
    - Fragmented information sources make it hard to get reliable answers
    - Generic AI tools may hallucinate agricultural facts or ignore safety constraints

    ### Our Approach

    KrishiSathi AI addresses these challenges through:
    1. **Multilingual RAG** — Retrieve from English documents, answer in Kannada when needed
    2. **Evidence grounding** — Every answer cites the source document and page number
    3. **Safety-first** — Chemical and dosage questions trigger expert referrals
    4. **Local inference** — LLM runs locally via Ollama (no cloud data exposure)
    """
)

st.divider()

# ---------------------------------------------------------------------------
# Technology stack
# ---------------------------------------------------------------------------
col1, col2 = st.columns(2)

with col1:
    st.markdown(
        """
        ## 🔧 Technology Stack

        | Layer | Technology |
        |---|---|
        | Application | Python 3.13, Streamlit 1.67 |
        | LLM Inference | Ollama + Qwen3:1.7b |
        | Orchestration | LangGraph 1.2 |
        | Embeddings | intfloat/multilingual-e5-small |
        | Vector Database | ChromaDB 1.5 |
        | PDF Processing | PyMuPDF |
        | Translation | IndicTrans2 (ai4bharat) |
        | Framework | LangChain Core |
        | Testing | pytest |
        | Linting | Ruff |
        """
    )

with col2:
    st.markdown(
        """
        ## 🏗️ Architecture Highlights

        - **Separation of concerns** — RAG, LLM, translation, and safety are
          completely independent modules
        - **Lazy model loading** — Translation model loads on first use, not at startup
        - **Graceful degradation** — App runs in English-only mode if translation
          model is unavailable
        - **Streamlit caching** — `@st.cache_resource` ensures heavy models load
          only once per session
        - **Structured state** — LangGraph TypedDict state enables clean node contracts
        - **Safety layers** — Pre-generation and post-generation safety checks
          operate independently of RAG
        """
    )

# ---------------------------------------------------------------------------
# Pipeline
# ---------------------------------------------------------------------------
st.divider()
st.markdown(
    """
    ## 🔄 QA Pipeline

    ```
    1. INPUT VALIDATION     — sanitize and validate user question
    2. LANGUAGE DETECTION   — Kannada Unicode range check (U+0C80–U+0CFF)
    3. EVIDENCE RETRIEVAL   — multilingual-e5-small semantic search, English only
    4. EVIDENCE VALIDATION  — similarity threshold filter
    5. SAFETY PRE-CHECK     — keyword screening for pesticides, dosages etc.
    6. CONTEXT BUILDING     — numbered evidence blocks with source IDs
    7. ANSWER GENERATION    — Qwen3:1.7b via Ollama, think=False, temp=0.2
    8. SAFETY POST-CHECK    — fabricated dose pattern detection
    9. TRANSLATION          — IndicTrans2 English→Kannada (if Kannada question)
    10. CITATION FORMATTING — safety disclaimers appended if needed
    ```
    """
)

# ---------------------------------------------------------------------------
# Limitations
# ---------------------------------------------------------------------------
st.divider()
st.markdown(
    """
    ## ⚠️ Current Limitations

    1. **Knowledge base scope** — Only covers water management and organic farming.
       Needs more PDFs to cover crop diseases, pest management, etc.

    2. **Translation model access** — IndicTrans2 (`ai4bharat/indictrans2-en-indic-dist-200M`)
       requires authorized Hugging Face access. Without it, the app runs in English-only mode.
       When a Kannada question is asked, Qwen3 is prompted to answer in Kannada directly
       (quality may vary).

    3. **Local Ollama only** — The LLM runs locally. Cloud deployment requires a
       hosted LLM endpoint or a demo mode without generation.

    4. **Market data is synthetic** — The market intelligence module uses demo data.
       Real integration requires a mandi API (e.g., Agmarknet).

    5. **No document upload** — Currently documents must be added via the CLI scripts.
       A future version could support in-app document upload.
    """
)

# ---------------------------------------------------------------------------
# Responsible AI
# ---------------------------------------------------------------------------
st.divider()
st.markdown(
    """
    ## 🛡️ Responsible AI & Agricultural Safety

    KrishiSathi AI is a **decision-support tool, not an agricultural expert**.

    - Answers are grounded in retrieved documents but may be incomplete or incorrect.
    - **Never** follow dosage, pesticide, or chemical recommendations without consulting
      a qualified agronomist or the product label.
    - For safety-critical questions, always contact your local
      **Krishi Vigyan Kendra (KVK)** or state agricultural department.
    - This tool does not replace government advisories.
    """
)

# ---------------------------------------------------------------------------
# System info
# ---------------------------------------------------------------------------
st.divider()
with st.expander("⚙️ System Information", expanded=False):
    st.markdown(
        f"""
        | Property | Value |
        |---|---|
        | App version | {settings.app_version} |
        | Environment | {settings.environment} |
        | LLM model | `{settings.ollama_model}` |
        | Ollama URL | `{settings.ollama_base_url}` |
        | Translation enabled | {settings.translation_enabled} |
        | Translation model | `{settings.translation_model}` |
        | Safety enabled | {settings.safety_enabled} |
        | Log level | {settings.log_level} |
        """
    )
