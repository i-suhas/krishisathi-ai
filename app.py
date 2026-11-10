"""
KrishiSathi AI — Main Streamlit Application

This file is the entry point for the Streamlit multi-page application.
Run with:
    streamlit run app.py
"""

import logging
import os
import streamlit as st

# ---------------------------------------------------------------------------
# Load secrets from Streamlit Cloud (if running on cloud)
# On local dev, these come from .env via python-dotenv in settings.py
# ---------------------------------------------------------------------------
try:
    for key, val in st.secrets.items():
        if key not in os.environ:
            os.environ[key] = str(val)
except Exception:
    pass  # Running locally without secrets — .env handles it

from config.settings import settings

# ---------------------------------------------------------------------------
# Logging setup (do this before any imports that log)
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=getattr(logging, settings.log_level, logging.INFO),
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
    datefmt="%H:%M:%S",
)

# ---------------------------------------------------------------------------
# Page configuration — must be the first Streamlit call
# ---------------------------------------------------------------------------
st.set_page_config(
    page_title="KrishiSathi AI",
    page_icon="🌾",
    layout="wide",
    initial_sidebar_state="expanded",
    menu_items={
        "Get Help": "https://github.com/krishisathi-ai",
        "Report a bug": None,
        "About": (
            "KrishiSathi AI — Multilingual Agricultural Intelligence Platform\n\n"
            "Version 1.0.0 | Built with Streamlit, LangGraph, ChromaDB & Qwen3"
        ),
    },
)

# ---------------------------------------------------------------------------
# Custom CSS — professional agricultural aesthetic
# ---------------------------------------------------------------------------
st.markdown(
    """
    <style>
    /* ── Global typography ── */
    html, body, [class*="css"] {
        font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
    }

    /* ── Sidebar styling ── */
    section[data-testid="stSidebar"] {
        background: linear-gradient(180deg, #1B5E20 0%, #2E7D32 100%);
        color: white;
    }
    section[data-testid="stSidebar"] * {
        color: white !important;
    }
    section[data-testid="stSidebar"] .stSelectbox label,
    section[data-testid="stSidebar"] .stTextInput label {
        color: #C8E6C9 !important;
    }

    /* ── Main content area ── */
    .main .block-container {
        padding-top: 2rem;
        padding-bottom: 2rem;
        max-width: 1100px;
    }

    /* ── Metric cards ── */
    [data-testid="metric-container"] {
        background: #F1F8E9;
        border-radius: 8px;
        padding: 1rem;
        border: 1px solid #C8E6C9;
    }

    /* ── Chat bubbles ── */
    .krishisathi-user-bubble {
        background: #E8F5E9;
        border-radius: 12px 12px 4px 12px;
        padding: 0.75rem 1rem;
        margin-bottom: 0.5rem;
        border-left: 3px solid #2E7D32;
    }
    .krishisathi-assistant-bubble {
        background: #FAFAFA;
        border-radius: 12px 12px 12px 4px;
        padding: 0.75rem 1rem;
        margin-bottom: 0.5rem;
        border-left: 3px solid #81C784;
    }

    /* ── Demo data warning ── */
    .demo-warning {
        background: #FFF8E1;
        border: 1px solid #FFB300;
        border-radius: 6px;
        padding: 0.5rem 1rem;
        font-size: 0.85rem;
        color: #5D4037;
        margin-bottom: 1rem;
    }

    /* ── Source citation card ── */
    .source-card {
        background: #F9FBE7;
        border-radius: 6px;
        padding: 0.5rem 0.75rem;
        margin-bottom: 0.4rem;
        border: 1px solid #DCEDC8;
        font-size: 0.85rem;
    }

    /* ── Hide default Streamlit footer ── */
    footer {visibility: hidden;}
    </style>
    """,
    unsafe_allow_html=True,
)

# ---------------------------------------------------------------------------
# Sidebar — navigation and system status
# ---------------------------------------------------------------------------
with st.sidebar:
    st.image(
        "https://img.icons8.com/fluency/48/wheat.png",
        width=48,
    )
    st.title("KrishiSathi AI")
    st.caption("ಕೃಷಿ ಸಹಾಯಕ AI")

    st.divider()

    # Navigation hint (Streamlit handles navigation natively via pages/)
    st.markdown("**Navigate**")
    st.page_link("app.py", label="🏠 Home", icon=None)
    st.page_link("pages/1_🌾_Assistant.py", label="🌾 AI Assistant")
    st.page_link("pages/2_📈_Market.py", label="📈 Market Intelligence")
    st.page_link("pages/3_📚_Knowledge_Base.py", label="📚 Knowledge Base")
    st.page_link("pages/4_ℹ️_About.py", label="ℹ️ About")

    st.divider()

    # System status
    st.markdown("**System Status**")
    if st.button("🔍 Check Ollama", use_container_width=True):
        from backend.services.pipeline import check_ollama_health
        with st.spinner("Checking..."):
            health = check_ollama_health()
        st.info(health["message"])

    st.markdown(
        f"""
        <div style="font-size:0.75rem; color:#A5D6A7; margin-top:1rem;">
        Model: <code style="color:#C8E6C9">{settings.ollama_model}</code><br>
        Translation: {"Enabled" if settings.translation_enabled else "Disabled"}<br>
        Safety: {"Enabled" if settings.safety_enabled else "Disabled"}<br>
        Version: {settings.app_version}
        </div>
        """,
        unsafe_allow_html=True,
    )

# ---------------------------------------------------------------------------
# Home page content
# ---------------------------------------------------------------------------
st.markdown(
    """
    <div style="text-align:center; padding: 1rem 0 0.5rem 0;">
        <h1 style="color:#2E7D32; font-size:2.8rem; margin-bottom:0.2rem;">
            🌾 KrishiSathi AI
        </h1>
        <p style="font-size:1.2rem; color:#558B2F; margin-bottom:0.5rem;">
            ಕೃಷಿ ಸಹಾಯಕ AI
        </p>
        <p style="color:#666; font-size:1rem;">
            Multilingual Agricultural Intelligence &amp; Decision Support Platform
        </p>
    </div>
    """,
    unsafe_allow_html=True,
)

st.divider()

# Hero columns
col1, col2, col3 = st.columns(3)

with col1:
    st.markdown(
        """
        ### 🗣️ Ask in Any Language
        Ask agricultural questions in **English or Kannada**.
        The system understands both and returns answers in your language.
        """
    )

with col2:
    st.markdown(
        """
        ### 📄 Evidence-Grounded Answers
        Every answer is grounded in real agricultural documents.
        Sources and page numbers are always shown so you can verify.
        """
    )

with col3:
    st.markdown(
        """
        ### 🛡️ Safety-First Design
        Questions about pesticides, dosages and chemicals trigger
        safety disclaimers and expert referrals automatically.
        """
    )

st.divider()

# Quick start
st.subheader("Quick Start")
qcol1, qcol2 = st.columns([2, 1])

with qcol1:
    st.markdown(
        """
        **Example questions you can ask:**

        - *What are the water management practices for paddy cultivation?*
        - *How can I improve soil health organically?*
        - *ಭತ್ತದ ಬೆಳೆಗೆ ನೀರಿನ ನಿರ್ವಹಣೆ ಹೇಗೆ ಮಾಡಬೇಕು?*
        - *ಮಣ್ಣಿನ ಆರೋಗ್ಯವನ್ನು ಸಾವಯವ ವಿಧಾನದಲ್ಲಿ ಸುಧಾರಿಸುವುದು ಹೇಗೆ?*
        - *What are critical growth stages of paddy?*
        - *What is drip irrigation and how does it work?*

         Use the **AI Assistant** page in the sidebar to ask your question.
        """
    )

with qcol2:
    # System status metrics
    from backend.services.pipeline import check_ollama_health
    health = check_ollama_health()

    st.metric(
        label="Ollama LLM",
        value=" Online" if health.get("available") else "Offline",
    )

    # VectorDB check
    try:
        from backend.rag.vector_store import VectorStore
        from config.settings import settings as _s
        vs = VectorStore(
            persist_directory=str(_s.vector_db_dir),
            collection_name=_s.collection_name,
        )
        count = vs.count()
        st.metric(label="Knowledge Chunks", value=f"{count:,}")
    except Exception:
        st.metric(label="Knowledge Chunks", value="Unknown")

    from config.settings import settings as _s
    st.metric(
        label="Translation",
        value="Enabled" if _s.translation_enabled else "Disabled",
    )

st.divider()

# Architecture overview
with st.expander(" System Architecture", expanded=False):
    st.markdown(
        """
        ```
        User Question (English / Kannada)
              │
        ┌─────▼──────────────────────────────────────────────┐
        │  Input Validation & Language Detection              │
        │  (Unicode range check for Kannada U+0C80–U+0CFF)   │
        └─────┬──────────────────────────────────────────────┘
              │
        ┌─────▼──────────────────────────────────────────────┐
        │  Semantic Retrieval (multilingual-e5-small)         │
        │  → ChromaDB cosine similarity search                │
        │  → English-only document filter                     │
        └─────┬──────────────────────────────────────────────┘
              │
        ┌─────▼──────────────────────────────────────────────┐
        │  Evidence Validation (similarity threshold)         │
        └─────┬──────────────────────────────────────────────┘
              │
        ┌─────▼──────────────────────────────────────────────┐
        │  Safety Pre-Check (keyword screening)               │
        └─────┬──────────────────────────────────────────────┘
              │
        ┌─────▼──────────────────────────────────────────────┐
        │  English Answer Generation (Qwen3:1.7b via Ollama)  │
        │  → Evidence-grounded, citations included            │
        └─────┬──────────────────────────────────────────────┘
              │
        ┌─────▼──────────────────────────────────────────────┐
        │  Safety Post-Check (fabrication detection)          │
        └─────┬──────────────────────────────────────────────┘
              │
        ┌─────▼──────────────────────────────────────────────┐
        │  Kannada Translation (IndicTrans2 — when available) │
        └─────┬──────────────────────────────────────────────┘
              │
        ┌─────▼──────────────────────────────────────────────┐
        │  Citation Formatting + Safety Disclaimers           │
        └─────┴──────────────────────────────────────────────┘
              │
        Answer + Sources + Status → Streamlit UI
        ```
        """
    )

# Responsible AI notice
st.info(
    "**Responsible AI Notice:** KrishiSathi AI is a prototype decision-support tool, "
    "not a replacement for qualified agricultural experts, government advisories, or "
    "product label instructions. Always verify recommendations with a local agricultural "
    "officer or Krishi Vigyan Kendra before taking action."
)
