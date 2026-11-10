
import re
import unicodedata


def clean_text(text: str) -> str:
    """
    Normalize and clean extracted PDF text.
    Preserve meaningful paragraph and sentence boundaries.
    """

    if not isinstance(text, str):
        raise TypeError("Input text must be a string.")

    # Normalize Unicode characters (important for Kannada).
    text = unicodedata.normalize("NFC", text)

    # Remove null characters and form-feed characters.
    text = text.replace("\x00", "")
    text = text.replace("\f", "\n")

    # Normalize line endings.
    text = text.replace("\r\n", "\n")
    text = text.replace("\r", "\n")

    # Remove excessive horizontal whitespace.
    text = re.sub(r"[ \t]+", " ", text)

    # Remove excessive blank lines.
    text = re.sub(r"\n{3,}", "\n\n", text)

    return text.strip()
