"""
KrishiSathi AI — AI Agricultural Assistant Page

Fixes applied:
  - Voice input: uses postMessage bridge to properly update Streamlit session state
  - Example questions: writes directly to session state key so text_area reflects it
  - Submit on example click: sets auto_submit flag so question runs immediately
"""

import streamlit as st
import streamlit.components.v1 as components

from config.settings import settings

st.set_page_config(
    page_title="AI Assistant — KrishiSathi AI",
    page_icon="🌾",
    layout="wide",
)

# ---------------------------------------------------------------------------
# Custom CSS
# ---------------------------------------------------------------------------
st.markdown(
    """
    <style>
    .user-msg {
        background:#E8F5E9; border-radius:12px 12px 4px 12px;
        padding:0.8rem 1rem; margin:0.4rem 0; border-left:3px solid #2E7D32;
    }
    .assistant-msg {
        background:#FAFAFA; border-radius:12px 12px 12px 4px;
        padding:0.8rem 1rem; margin:0.4rem 0; border-left:3px solid #81C784;
    }
    .source-badge {
        display:inline-block; background:#E8F5E9; color:#1B5E20;
        border-radius:4px; padding:0.1rem 0.4rem; font-size:0.78rem;
        font-weight:600; margin:0.1rem 0.2rem; border:1px solid #A5D6A7;
    }
    .status-pill {
        display:inline-block; border-radius:12px; padding:0.15rem 0.6rem;
        font-size:0.75rem; font-weight:600;
    }
    .status-answered   { background:#E8F5E9; color:#1B5E20; }
    .status-insufficient { background:#FFF8E1; color:#5D4037; }
    .status-error      { background:#FFEBEE; color:#B71C1C; }
    </style>
    """,
    unsafe_allow_html=True,
)

# ---------------------------------------------------------------------------
# Session state defaults
# ---------------------------------------------------------------------------
if "chat_history" not in st.session_state:
    st.session_state["chat_history"] = []
if "question_input" not in st.session_state:
    st.session_state["question_input"] = ""
if "auto_submit" not in st.session_state:
    st.session_state["auto_submit"] = False

# ---------------------------------------------------------------------------
# Sidebar — example questions
# ---------------------------------------------------------------------------
with st.sidebar:
    st.header("💡 Example Questions")
    st.markdown("**English**")
    examples_en = [
        # Water management (water managment.pdf)
        "What is the water requirement for paddy cultivation?",
        "What water level should be maintained in a transplanted paddy field?",
        # Fundamental Agriculture Knowledge
        "What is the Green Revolution and which crops benefited most?",
        "What is the ideal NPK ratio for cereal crops?",
        "What is the difference between field capacity and wilting point in soil?",
        "What are the main types of soil pH ranges in agriculture?",
        "What is crop rotation and what are its benefits?",
        "What is drip irrigation and how does it save water?",
        # Organic farming
        "How can I improve soil health organically?",
        "What are the principles of natural farming?",
    ]
    for ex in examples_en:
        if st.button(ex, key=f"ex_en_{ex[:28]}", use_container_width=True):
            st.session_state["question_input"] = ex
            st.session_state["auto_submit"] = True
            st.rerun()

    st.markdown("**ಕನ್ನಡ (Kannada)**")
    examples_kn = [
        "ಭತ್ತದ ಬೆಳೆಗೆ ನೀರಿನ ಅವಶ್ಯಕತೆ ಎಷ್ಟು?",
        "ಹಸಿರು ಕ್ರಾಂತಿ ಎಂದರೇನು?",
        "ಮಣ್ಣಿನ ಆರೋಗ್ಯವನ್ನು ಸಾವಯವ ವಿಧಾನದಲ್ಲಿ ಸುಧಾರಿಸುವುದು ಹೇಗೆ?",
        "ಭತ್ತದ ಬೆಳೆಯ ನಿರ್ಣಾಯಕ ಬೆಳವಣಿಗೆ ಹಂತಗಳು ಯಾವುವು?",
        "ಸಾವಯವ ಕೃಷಿಯ ತತ್ವಗಳು ಯಾವುವು?",
    ]
    for ex in examples_kn:
        if st.button(ex, key=f"ex_kn_{ex[:22]}", use_container_width=True):
            st.session_state["question_input"] = ex
            st.session_state["auto_submit"] = True
            st.rerun()

    st.divider()
    if st.button("🗑️ Clear Chat", use_container_width=True):
        st.session_state["chat_history"] = []
        st.session_state["question_input"] = ""
        st.rerun()

# ---------------------------------------------------------------------------
# Header
# ---------------------------------------------------------------------------
st.title("🌾 AI Agricultural Assistant")
st.caption(
    "Ask agricultural questions in English or Kannada. "
    "Answers are grounded in evidence from the knowledge base."
)

# ---------------------------------------------------------------------------
# Chat history display
# ---------------------------------------------------------------------------
if st.session_state["chat_history"]:
    for entry in st.session_state["chat_history"]:
        st.markdown(
            f'<div class="user-msg">👤 <strong>You:</strong><br>{entry["question"]}</div>',
            unsafe_allow_html=True,
        )

        answer_html = entry["answer"].replace("\n", "<br>")
        status = entry.get("status", "answered")
        status_class = {
            "answered": "status-answered",
            "insufficient_evidence": "status-insufficient",
            "error": "status-error",
        }.get(status, "status-answered")
        status_label = {
            "answered": "✅ Answered",
            "insufficient_evidence": "⚠️ Insufficient Evidence",
            "error": "❌ Error",
        }.get(status, status)

        st.markdown(
            f"""<div class="assistant-msg">
                🌾 <strong>KrishiSathi AI</strong>
                <span class="status-pill {status_class}">{status_label}</span>
                <br><br>{answer_html}
            </div>""",
            unsafe_allow_html=True,
        )

        trans_status = entry.get("translation_status", "")
        if trans_status == "translation_success":
            st.success("🔤 Translated to Kannada.", icon="✅")
        elif trans_status == "translation_unavailable":
            st.warning("🔤 Translation unavailable — showing English answer.", icon="⚠️")

        sources = entry.get("sources", [])
        if sources:
            with st.expander(f"📄 Sources ({len(sources)})", expanded=False):
                for src in sources:
                    sim = src.get("similarity")
                    sim_str = f" · {sim:.0%} relevant" if sim else ""
                    st.markdown(
                        f"""<div style="background:#F9FBE7;border-radius:6px;
                            padding:0.4rem 0.7rem;margin-bottom:0.3rem;
                            border:1px solid #DCEDC8;font-size:0.85rem;">
                            <span class="source-badge">{src.get('source_id','')}</span>
                            <strong>{src.get('source','Unknown')}</strong>
                            · Page {src.get('page','?')}{sim_str}
                        </div>""",
                        unsafe_allow_html=True,
                    )
        st.markdown("---")
else:
    st.info("👋 Welcome! Ask a question below or pick an example from the sidebar.")

# ---------------------------------------------------------------------------
# Input area
# ---------------------------------------------------------------------------
st.divider()

# ── Voice input component ──────────────────────────────────────────────────
# The component listens for a custom "voiceResult" postMessage from the
# iframe and stores it in a Streamlit query param so we can read it back.
# A simpler approach: render the voice button in an iframe that calls
# window.parent.postMessage, then poll with st.query_params.

VOICE_JS = """
<!DOCTYPE html>
<html>
<head>
<style>
  body { margin:0; padding:0; font-family:system-ui,sans-serif; background:transparent; }
  .row { display:flex; align-items:center; gap:8px; flex-wrap:wrap; }
  #voice-btn {
    background:#E8F5E9; border:1.5px solid #A5D6A7; border-radius:8px;
    padding:7px 16px; cursor:pointer; font-size:14px; color:#1B5E20;
    font-weight:600; transition:all 0.2s; white-space:nowrap;
  }
  #voice-btn:hover { background:#C8E6C9; }
  #voice-btn.listening { background:#FFCDD2; border-color:#EF9A9A; color:#B71C1C; }
  #lang-select {
    padding:6px 10px; border-radius:6px; border:1.5px solid #A5D6A7;
    font-size:13px; color:#1B5E20; background:#F1F8E9; cursor:pointer;
  }
  #status { font-size:12px; color:#555; flex:1; min-width:120px; }
  #interim { font-size:12px; color:#888; font-style:italic; }
</style>
</head>
<body>
<div class="row">
  <button id="voice-btn" onclick="toggleVoice()">🎤 Voice Input</button>
  <select id="lang-select">
    <option value="en-IN">English</option>
    <option value="kn-IN">ಕನ್ನಡ (Kannada)</option>
  </select>
  <span id="status">Chrome / Edge only</span>
</div>
<div id="interim"></div>

<script>
var recognition = null;
var listening = false;

function toggleVoice() {
  if (listening) { if (recognition) recognition.stop(); return; }

  if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
    document.getElementById('status').textContent = '❌ Use Chrome or Edge for voice input';
    return;
  }

  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  recognition = new SR();

  var lang = document.getElementById('lang-select').value;
  recognition.lang = lang;
  recognition.continuous = false;
  recognition.interimResults = true;   // show partial results for feedback
  recognition.maxAlternatives = 3;     // get top 3, pick highest confidence

  var btn    = document.getElementById('voice-btn');
  var status = document.getElementById('status');
  var interim = document.getElementById('interim');

  recognition.onstart = function() {
    listening = true;
    btn.textContent = '⏹ Stop';
    btn.classList.add('listening');
    status.textContent = lang === 'kn-IN' ? '🔴 ಮಾತನಾಡಿ...' : '🔴 Speak now...';
    interim.textContent = '';
  };

  recognition.onresult = function(event) {
    var last = event.results[event.results.length - 1];

    if (!last.isFinal) {
      // Show interim (partial) transcript as user speaks
      interim.textContent = '…' + last[0].transcript;
      return;
    }

    // Final result — pick the alternative with highest confidence
    var best = last[0];
    for (var i = 1; i < last.length; i++) {
      if (last[i].confidence > best.confidence) best = last[i];
    }

    var transcript = best.transcript.trim();
    var conf = best.confidence ? Math.round(best.confidence * 100) : '?';
    interim.textContent = '';

    if (conf !== '?' && conf < 40) {
      status.textContent = '⚠️ Low confidence (' + conf + '%) — please try again';
      return;
    }

    status.textContent = '✅ "' + transcript + '" (' + conf + '%)';

    // Send to Streamlit
    window.parent.postMessage({
      type: 'streamlit:setComponentValue',
      value: transcript
    }, '*');
  };

  recognition.onerror = function(event) {
    interim.textContent = '';
    var msgs = {
      'not-allowed': '❌ Microphone blocked — allow access in browser settings',
      'no-speech':   '⚠️ No speech detected — try speaking louder',
      'network':     '❌ Network error — check connection',
      'aborted':     'Stopped.'
    };
    status.textContent = msgs[event.error] || ('❌ Error: ' + event.error);
    btn.textContent = '🎤 Voice Input';
    btn.classList.remove('listening');
    listening = false;
  };

  recognition.onend = function() {
    listening = false;
    btn.textContent = '🎤 Voice Input';
    btn.classList.remove('listening');
    interim.textContent = '';
    if (status.textContent.startsWith('🔴')) status.textContent = 'Ready.';
  };

  recognition.start();
}
</script>
</body>
</html>
"""

# Render voice component and capture its value
voice_result = components.html(VOICE_JS, height=70)

# If voice returned a transcript, put it in session state
if voice_result and isinstance(voice_result, str) and voice_result.strip():
    st.session_state["question_input"] = voice_result.strip()
    st.rerun()

# ── Text input ─────────────────────────────────────────────────────────────
user_input = st.text_area(
    "Your question (English or Kannada)",
    value=st.session_state["question_input"],
    placeholder="Type here, use voice above, or pick an example from the sidebar ➡️",
    height=100,
    key="question_textarea",
)

# Sync manual edits back to session state
if user_input != st.session_state["question_input"]:
    st.session_state["question_input"] = user_input

# ── Submit button ──────────────────────────────────────────────────────────
col1, col2 = st.columns([2, 5])
with col1:
    submit_btn = st.button(
        "🌾 Ask KrishiSathi AI",
        type="primary",
        disabled=not st.session_state["question_input"].strip(),
        use_container_width=True,
    )
with col2:
    st.markdown(
        "<small style='color:#9E9E9E;line-height:2.5'>Tip: Voice input works in Chrome / Edge. "
        "Allow microphone access when prompted.</small>",
        unsafe_allow_html=True,
    )

# ── Auto-submit for example questions ─────────────────────────────────────
should_submit = submit_btn or st.session_state.get("auto_submit", False)

if should_submit and st.session_state["question_input"].strip():
    # Clear auto_submit flag immediately
    st.session_state["auto_submit"] = False

    question = st.session_state["question_input"].strip()

    with st.spinner("🔍 Searching knowledge base and generating answer..."):
        from backend.services.pipeline import run_qa
        result = run_qa(question)

    st.session_state["chat_history"].append({
        "question": question,
        "answer": result.get("final_answer", "No answer generated."),
        "sources": result.get("sources", []),
        "status": result.get("status", "answered"),
        "translation_status": result.get("translation_status", ""),
        "translation_message": result.get("translation_message", ""),
        "response_language": result.get("response_language", "English"),
    })

    # Clear input after submit
    st.session_state["question_input"] = ""
    st.rerun()

# ---------------------------------------------------------------------------
# Footer
# ---------------------------------------------------------------------------
st.markdown(
    "<div style='color:#9E9E9E;font-size:0.78rem;margin-top:1rem;'>"
    "⚠️ KrishiSathi AI is a prototype. Always verify with a qualified agricultural expert."
    "</div>",
    unsafe_allow_html=True,
)
