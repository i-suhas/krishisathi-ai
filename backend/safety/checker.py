"""
KrishiSathi AI — Agricultural Safety Checker

Provides pre-generation and post-generation safety screening for
questions and answers involving pesticides, fertilizers, and other
chemically sensitive agricultural topics.

Design principles:
  - Conservative: err on the side of caution for chemical questions
  - Independent: does not touch RAG or LLM logic
  - Transparent: returns structured results with reasoning
  - Non-blocking: flags issues without hard-failing the pipeline
"""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass, field
from typing import List

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Safety categories and keywords
# ---------------------------------------------------------------------------

# Each category maps to a set of keywords (lowercase, regex-ready).
# These are intentionally conservative — false positives are preferable
# to missing a genuine safety concern.

SAFETY_CATEGORIES: dict[str, list[str]] = {
    "pesticide": [
        "pesticide", "insecticide", "herbicide", "fungicide", "acaricide",
        "nematicide", "rodenticide", "biocide",
        "chlorpyrifos", "malathion", "cypermethrin", "imidacloprid",
        "glyphosate", "paraquat", "2,4-d", "atrazine", "mancozeb",
        "carbendazim", "lambda-cyhalothrin", "deltamethrin", "endosulfan",
        "monocrotophos", "dimethoate", "profenofos", "quinalphos",
        # Kannada phonetics
        "ಕೀಟನಾಶಕ", "ಶಿಲೀಂಧ್ರನಾಶಕ", "ಕಳೆನಾಶಕ",
    ],
    "fertilizer_chemical": [
        "urea", "dap", "npk", "mop", "ssp", "ammonium nitrate",
        "potassium chloride", "superphosphate", "calcium ammonium nitrate",
        "micronutrient", "zinc sulphate", "borax", "ferrous sulphate",
        "soil acidifier", "soil alkalizer",
    ],
    "dosage": [
        "ml per litre", "ml/litre", "ml per liter", "grams per litre",
        "kg per hectare", "kg/ha", "litres per hectare", "l/ha",
        "ppm", "parts per million", "dilution ratio", "concentration",
        "mixing ratio", "spray dose", "application rate", "dose",
        "dosage", "how much", "how many",
        "ಡೋಸ್", "ಮೋತಾದ",
    ],
    "mixing": [
        "mix with", "mixing", "combination", "tank mix", "combined spray",
        "do not mix", "compatibility", "incompatible",
        "mixture", "blend pesticide", "cocktail",
    ],
    "withdrawal": [
        "withdrawal period", "pre-harvest interval", "phi",
        "waiting period", "safe to eat", "harvest after",
        "residue", "mrl", "maximum residue limit",
    ],
    "toxicity": [
        "poison", "poisoning", "toxic", "toxicity", "lethal",
        "ld50", "oral toxicity", "skin irritation", "eye irritation",
        "inhalation", "exposure", "safety precaution", "protective gear",
        "gloves", "mask", "antidote", "first aid", "emergency",
        "ವಿಷ", "ವಿಷಕಾರಿ",
    ],
}

# Keywords that always require an expert disclaimer regardless of context.
ALWAYS_DISCLAIMER_KEYWORDS: list[str] = [
    "chlorpyrifos", "paraquat", "monocrotophos", "endosulfan",
    "ammonium nitrate", "poison", "antidote", "first aid",
    "emergency", "ld50", "withdrawal period", "pre-harvest interval",
]

# Post-generation flags: patterns that suggest fabricated or unsafe content.
FABRICATION_PATTERNS: list[str] = [
    # Specific decimal doses the LLM might invent
    r"\d+(\.\d+)?\s*(ml|g|kg|litre|liter|l)\s*(per|/)\s*(litre|liter|ha|hectare|acre)",
    r"\d+(\.\d+)?\s*ppm",
    # Mixing instructions
    r"mix\s+\w+\s+with\s+\w+",
    r"do not mix",
]


# ---------------------------------------------------------------------------
# Result dataclasses
# ---------------------------------------------------------------------------

@dataclass
class SafetyFlag:
    category: str
    matched_term: str
    severity: str  # "info", "caution", "warning"


@dataclass
class SafetyCheckResult:
    is_flagged: bool
    flags: List[SafetyFlag] = field(default_factory=list)
    requires_disclaimer: bool = False
    disclaimer_text: str = ""
    summary: str = ""

    @property
    def categories(self) -> List[str]:
        return list({f.category for f in self.flags})


# ---------------------------------------------------------------------------
# Disclaimer templates
# ---------------------------------------------------------------------------

DISCLAIMER_EN = (
    "⚠️ **Agricultural Safety Notice:** "
    "This response involves pesticides, chemical fertilizers or dosage "
    "information. Always read and follow the product label instructions. "
    "Do not mix chemicals unless explicitly approved. "
    "Consult a qualified agronomist or your local **Krishi Vigyan Kendra** "
    "before applying any chemical treatment. "
    "This system does not provide certified chemical application advice."
)

DISCLAIMER_KN = (
    "⚠️ **ಕೃಷಿ ಸುರಕ್ಷತಾ ಸೂಚನೆ:** "
    "ಈ ಉತ್ತರದಲ್ಲಿ ಕೀಟನಾಶಕ, ರಾಸಾಯನಿಕ ಗೊಬ್ಬರ ಅಥವಾ ಪ್ರಮಾಣ ಮಾಹಿತಿ ಇದೆ. "
    "ಯಾವಾಗಲೂ ಉತ್ಪನ್ನ ಲೇಬಲ್ ಸೂಚನೆಗಳನ್ನು ಓದಿ ಮತ್ತು ಅನುಸರಿಸಿ. "
    "ಯಾವುದೇ ರಾಸಾಯನಿಕ ಚಿಕಿತ್ಸೆ ಅನ್ವಯಿಸುವ ಮೊದಲು "
    "ನಿಮ್ಮ ಸ್ಥಳೀಯ **ಕೃಷಿ ವಿಜ್ಞಾನ ಕೇಂದ್ರ** ಸಂಪರ್ಕಿಸಿ."
)


# ---------------------------------------------------------------------------
# SafetyChecker
# ---------------------------------------------------------------------------

class SafetyChecker:
    """
    Screens agricultural questions and answers for safety-sensitive content.

    Usage:
        checker = SafetyChecker()

        # Before sending to LLM:
        result = checker.check_question("How much chlorpyrifos to apply?")
        if result.requires_disclaimer:
            # Append disclaimer to system prompt or final answer

        # After LLM generation:
        result = checker.check_answer(answer_text)
        if result.is_flagged:
            # Append disclaimer to displayed answer
    """

    def __init__(self) -> None:
        # Pre-compile regex patterns for performance.
        self._category_patterns: dict[str, re.Pattern] = {}
        for category, keywords in SAFETY_CATEGORIES.items():
            escaped = [re.escape(kw) for kw in keywords]
            pattern = "|".join(escaped)
            self._category_patterns[category] = re.compile(
                pattern, re.IGNORECASE | re.UNICODE
            )

        self._always_disclaimer_pattern = re.compile(
            "|".join(re.escape(kw) for kw in ALWAYS_DISCLAIMER_KEYWORDS),
            re.IGNORECASE | re.UNICODE,
        )

        self._fabrication_patterns = [
            re.compile(p, re.IGNORECASE) for p in FABRICATION_PATTERNS
        ]

    # ------------------------------------------------------------------
    # Public methods
    # ------------------------------------------------------------------

    def check_question(self, question: str) -> SafetyCheckResult:
        """
        Screen a user question before it enters the LLM pipeline.
        Returns a SafetyCheckResult with flags and disclaimer recommendation.
        """
        return self._screen_text(question, context="question")

    def check_answer(self, answer: str) -> SafetyCheckResult:
        """
        Screen an LLM-generated answer for potentially fabricated
        chemical dosages or unsafe mixing instructions.
        """
        result = self._screen_text(answer, context="answer")

        # Additional check: fabricated dose patterns in generated answer
        for pattern in self._fabrication_patterns:
            match = pattern.search(answer)
            if match:
                result.is_flagged = True
                result.flags.append(
                    SafetyFlag(
                        category="fabricated_dosage",
                        matched_term=match.group(0),
                        severity="warning",
                    )
                )
                result.requires_disclaimer = True

        if result.requires_disclaimer:
            result.disclaimer_text = DISCLAIMER_EN

        return result

    def get_disclaimer(self, language: str = "english") -> str:
        """Return the safety disclaimer in the requested language."""
        if language.lower() in ("kannada", "kan_knda"):
            return DISCLAIMER_KN
        return DISCLAIMER_EN

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    def _screen_text(self, text: str, context: str) -> SafetyCheckResult:
        """Core screening logic shared by question and answer checks."""
        flags: list[SafetyFlag] = []
        requires_disclaimer = False

        # Check each safety category.
        for category, pattern in self._category_patterns.items():
            match = pattern.search(text)
            if match:
                severity = "caution" if category in (
                    "fertilizer_chemical", "dosage"
                ) else "warning"
                flags.append(
                    SafetyFlag(
                        category=category,
                        matched_term=match.group(0).lower(),
                        severity=severity,
                    )
                )

        # Check for always-disclaimer terms.
        if self._always_disclaimer_pattern.search(text):
            requires_disclaimer = True

        is_flagged = len(flags) > 0

        # Also require disclaimer if any warning-level flags exist.
        if any(f.severity == "warning" for f in flags):
            requires_disclaimer = True

        summary = ""
        if is_flagged:
            categories = list({f.category for f in flags})
            summary = (
                f"{context.capitalize()} contains safety-sensitive content: "
                f"{', '.join(categories)}."
            )
            logger.info(
                "[SafetyChecker] %s flagged in %s: %s",
                context,
                categories,
                [f.matched_term for f in flags],
            )

        return SafetyCheckResult(
            is_flagged=is_flagged,
            flags=flags,
            requires_disclaimer=requires_disclaimer,
            disclaimer_text=DISCLAIMER_EN if requires_disclaimer else "",
            summary=summary,
        )
