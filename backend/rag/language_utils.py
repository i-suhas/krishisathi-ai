"""
KrishiSathi AI — Language Utilities

Standalone language detection utilities that do NOT import LangGraph.
Import these in tests and other modules instead of importing from workflow.py.
"""

from __future__ import annotations


def contains_kannada(text: str) -> bool:
    """
    Return True if text contains any Kannada Unicode characters.
    Kannada Unicode block: U+0C80 to U+0CFF.
    """
    return any("\u0C80" <= char <= "\u0CFF" for char in text)


def get_response_language(question: str) -> str:
    """
    Determine the response language from the question.
    Returns 'Kannada' if Kannada characters are detected, else 'English'.
    """
    return "Kannada" if contains_kannada(question) else "English"
