"""
KrishiSathi AI — Translation Module

Provides English → Kannada translation using IndicTrans2 (ai4bharat).
Falls back gracefully when the model is unavailable or the translation
flag is disabled.

Architecture decision:
  Qwen3 generates an evidence-grounded English answer.
  This module translates that answer into Kannada.
  The two concerns are kept completely separate.

Gated model access:
  ai4bharat/indictrans2-en-indic-dist-200M requires HF authorization.
  Set HUGGINGFACE_TOKEN in .env after getting access at:
  https://huggingface.co/ai4bharat/indictrans2-en-indic-dist-200M
  If the token is absent or invalid, translation is skipped and the
  English answer is returned with a clear status flag.
"""

from __future__ import annotations

import logging
from typing import Optional

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Translation status constants
# ---------------------------------------------------------------------------

class TranslationStatus:
    SUCCESS = "translation_success"
    UNAVAILABLE = "translation_unavailable"   # model not loaded
    DISABLED = "translation_disabled"         # flag off in config
    FAILED = "translation_failed"             # runtime error


# ---------------------------------------------------------------------------
# Result class
# ---------------------------------------------------------------------------

class TranslationResult:
    """Holds the result of a translation attempt."""

    def __init__(
        self,
        translated_text: str,
        status: str,
        source_text: str,
        message: str = "",
    ) -> None:
        self.translated_text = translated_text
        self.status = status
        self.source_text = source_text
        self.message = message

    @property
    def success(self) -> bool:
        return self.status == TranslationStatus.SUCCESS

    def __repr__(self) -> str:
        return (
            f"TranslationResult(status={self.status!r}, "
            f"chars={len(self.translated_text)})"
        )


# ---------------------------------------------------------------------------
# Translator
# ---------------------------------------------------------------------------

class Translator:
    """
    Wraps IndicTrans2 for English → Kannada translation.

    Lazy-loads the model on first use to avoid blocking Streamlit startup.
    Thread-safe for single-threaded Streamlit execution.
    """

    SOURCE_LANG = "eng_Latn"
    TARGET_LANG = "kan_Knda"

    def __init__(
        self,
        model_name: str = "ai4bharat/indictrans2-en-indic-dist-200M",
        device: str = "cpu",
        hf_token: Optional[str] = None,
        enabled: bool = True,
    ) -> None:
        self.model_name = model_name
        self.device = device
        self.hf_token = hf_token or ""
        self.enabled = enabled

        self._model = None
        self._tokenizer = None
        self._processor = None
        self._load_attempted = False
        self._available = False

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def translate(self, english_text: str) -> TranslationResult:
        """
        Translate English agricultural text to Kannada.

        Returns TranslationResult.  On any error, returns the original
        English text with an appropriate status so the caller can display
        the English answer instead of an empty response.
        """
        if not english_text.strip():
            return TranslationResult(
                translated_text=english_text,
                status=TranslationStatus.SUCCESS,
                source_text=english_text,
                message="Empty input, nothing to translate.",
            )

        if not self.enabled:
            return TranslationResult(
                translated_text=english_text,
                status=TranslationStatus.DISABLED,
                source_text=english_text,
                message="Translation is disabled in configuration.",
            )

        if not self._load_attempted:
            self._try_load_model()

        if not self._available:
            return TranslationResult(
                translated_text=english_text,
                status=TranslationStatus.UNAVAILABLE,
                source_text=english_text,
                message=(
                    "Translation model is not available. "
                    "Showing English answer instead. "
                    "To enable Kannada translation, obtain access to "
                    "ai4bharat/indictrans2-en-indic-dist-200M on "
                    "Hugging Face and set HUGGINGFACE_TOKEN in .env."
                ),
            )

        try:
            return self._run_translation(english_text)
        except Exception as exc:
            logger.error("Translation runtime error: %s", exc, exc_info=True)
            return TranslationResult(
                translated_text=english_text,
                status=TranslationStatus.FAILED,
                source_text=english_text,
                message=f"Translation failed at runtime: {exc}",
            )

    @property
    def is_available(self) -> bool:
        """True if the translation model is loaded and ready."""
        return self._available

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    def _try_load_model(self) -> None:
        """
        Attempt to load the IndicTrans2 model.
        Sets self._available = True only on full success.
        Always sets self._load_attempted = True so we do not retry.
        """
        self._load_attempted = True
        logger.info("Attempting to load translation model: %s", self.model_name)

        try:
            import torch  # noqa: F401
            from transformers import AutoTokenizer, AutoModelForSeq2SeqLM  # noqa: F401
            from IndicTransToolkit import IndicProcessor  # noqa: F401
        except ImportError as exc:
            logger.warning(
                "Translation dependencies not importable: %s. "
                "Translation will be unavailable.",
                exc,
            )
            return

        # Build kwargs — only add token if present.
        load_kwargs: dict = {"trust_remote_code": True}
        if self.hf_token:
            load_kwargs["token"] = self.hf_token

        try:
            from IndicTransToolkit import IndicProcessor
            from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
            import torch  # noqa: F811

            self._processor = IndicProcessor(inference=True)
            logger.info("IndicProcessor initialized.")

            self._tokenizer = AutoTokenizer.from_pretrained(
                self.model_name, **load_kwargs
            )
            logger.info("Tokenizer loaded.")

            self._model = AutoModelForSeq2SeqLM.from_pretrained(
                self.model_name, **load_kwargs
            ).to(self.device)
            self._model.eval()
            logger.info("Translation model loaded on %s.", self.device)

            self._available = True

        except Exception as exc:
            msg = str(exc)
            if "403" in msg or "gated" in msg.lower() or "GatedRepo" in msg:
                logger.warning(
                    "Translation model access denied (Gated HF repo). "
                    "Request access at https://huggingface.co/%s "
                    "and set HUGGINGFACE_TOKEN in .env. "
                    "The application will run in English-only mode.",
                    self.model_name,
                )
            elif "token" in msg.lower() or "authentication" in msg.lower():
                logger.warning(
                    "Authentication error loading translation model. "
                    "Check HUGGINGFACE_TOKEN in .env."
                )
            else:
                logger.warning(
                    "Translation model could not be loaded: %s. "
                    "English-only mode active.",
                    exc,
                )

    def _run_translation(self, english_text: str) -> TranslationResult:
        """Run actual translation with the loaded model."""
        import torch
        from transformers import AutoTokenizer

        sentences = [english_text]

        batch = self._processor.preprocess_batch(
            sentences,
            src_lang=self.SOURCE_LANG,
            tgt_lang=self.TARGET_LANG,
            visualize=False,
        )

        inputs = self._tokenizer(
            batch,
            padding="longest",
            truncation=True,
            max_length=512,
            return_tensors="pt",
        ).to(self.device)

        with torch.inference_mode():
            generated_tokens = self._model.generate(
                **inputs,
                num_beams=5,
                num_return_sequences=1,
                max_length=512,
            )

        decoded = self._tokenizer.batch_decode(
            generated_tokens,
            skip_special_tokens=True,
            clean_up_tokenization_spaces=True,
        )

        translations = self._processor.postprocess_batch(
            decoded,
            lang=self.TARGET_LANG,
        )

        kannada_text = translations[0] if translations else english_text

        logger.info(
            "Translation complete. Input chars: %d → Output chars: %d",
            len(english_text),
            len(kannada_text),
        )

        return TranslationResult(
            translated_text=kannada_text,
            status=TranslationStatus.SUCCESS,
            source_text=english_text,
        )
