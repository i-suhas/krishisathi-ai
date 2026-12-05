"""Request scope and immutable evidence selection for the curated library."""

from collections.abc import Sequence
from dataclasses import dataclass
from hashlib import sha256
from itertools import combinations
import re
import unicodedata

from .engine import Source


SENTENCE_BOUNDARY = re.compile(r"(?<=[.!?।])\s+")
WORD_BOUNDARY = re.compile(r"[^\w\u0c80-\u0cff]+")
FILLERS = set(
    "a about according an and are as ask at be by can could did do does explain find for from give help how i in information is it know me might of on or please reference say share should tell than that the their there these they this to us use was were what when where whether which who why will with would you your "
    "affect affects article atlas detail document guide library mean means note question source summary overview type kind relevant pile "
    "ಏನು ಏಕೆ ಯಾಕೆ ಹೇಗೆ ಏನನ್ನು ಯಾವ ಯಾವುದು ಬಗ್ಗೆ ಮತ್ತು ಎಂದು ಬೇಕು ಇದೆ ಎಲ್ಲಿ ಯಾವಾಗ ಅಥವಾ ಏನಾದರೂ ರೀತಿಯ ಹೊಲದಲ್ಲಿ ಮಾಡುತ್ತದೆ".split()
)
EQUIVALENTS = (
    "agromet agrometeorological", "check checking monitor monitoring inspect", "report reports reporting show shows list lists include includes contain contains",
    "blocked blocking block plugged plug plugging clog clogged clogging", "air airflow aeration", "district districts", "root roots",
    "needed needs requirements requirement require requires required need adequate", "rain rainfall", "publish publishes published publication",
    "test testing tested tests", "local nearest nearby", "field farm holding plot", "risk problem constraint barrier concern",
    "advise guidance advisory advisories advice recommend recommends recommendation recommendations",
    "fit suited suitable suitability", "irrigation irrigating irrigated irrigations irrigate", "fertiliser fertilizer",
    "mulch mulching", "compost composting", "dry drying dries", "remain stays staying", "decompose decomposition decomposes decomposing",
    "ಫಿಲ್ಟರ್ ಫಿಲ್ಟರನ್ನು ಫಿಲ್ಟರಿನ", "ನೀರಾವರಿ ನೀರಾವರಿಯಲ್ಲಿ ನೀರಾವರಿಯ", "ರಾಗಿ ರಾಗಿಗೆ ರಾಗಿಯನ್ನು ರಾಗಿಯ", "ಮಣ್ಣು ಮಣ್ಣಿನ ಮಣ್ಣಿಗೆ ಮಣ್ಣಿನಲ್ಲಿ",
    "ನಿಂತರೆ ನಿಲ್ಲುವ ನಿಲ್ಲುವುದು ನಿಲ್ಲುವಿಕೆ", "ಸಮಸ್ಯೆ ಸಮಸ್ಯೆಯೇ ಸಮಸ್ಯೆಯ ಸಮಸ್ಯೆಗಳು ಅಡ್ಡಿ", "ಸೂಕ್ತ ಸೂಕ್ತತೆ ಸೂಕ್ತವಾದ ಸೂಕ್ತತೆಯನ್ನು",
    "ಮಳೆ ಮಳೆಯ ಮಳೆಯನ್ನು ಮಳೆಯು ಮಳೆಯಿಂದ", "ಕಾಂಪೋಸ್ಟ್ ಕಾಂಪೋಸ್ಟಿನ ಕಾಂಪೋಸ್ಟ್‌ನ", "ನೀರು ನೀರಿನ ನೀರನ್ನು ನೀರಿನಿಂದ",
    "ಚೀಟಿ ಚೀಟಿಯಲ್ಲಿ ಚೀಟಿಯ", "ಮಾದರಿ ಮಾದರಿಯನ್ನು ಮಾದರಿಯ ಮಾದರಿಗಳು", "ತೇವಾಂಶ ತೇವಾಂಶದ ತೇವಾಂಶವನ್ನು",
)
CANONICAL = {word: group.split()[0] for group in EQUIVALENTS for word in group.split()}
PHRASES = (
    (r"\b(?:water[ -]?logg(?:ed|ing)|standing water|water (?:stands|pools)|poor drainage)\b", " drainageproblem "),
    (r"\b(?:electrical conductivity|e\.?c\.?)\b", " electricalconductivity "),
    (r"\b(?:ragi|finger millet)\b", " ragi "),
    (r"\b(?:rainwater|rain water)\b", " rain "),
    (r"\bwhat\s+(?:exact(?:ly)?|specific)\b", " what "),
    (r"\bstands? for\b", " mean "),
    (r"\bgrows? best(?:\s+in)?\b", " suitable "),
    (r"ನೀರು\s+(?:ನಿಂತರೆ|ನಿಲ್ಲುವಿಕೆ|ನಿಲ್ಲುವುದು|ನಿಲ್ಲುವ|ನಿಲ್ಲದಿರುವ)|ನೀರು\s+ಸರಿಯಾಗಿ\s+ಬಸಿದು\s+ಹೋಗದಿರುವ", " ನೀರುನಿಲ್ಲುವಿಕೆ "),
)
SCHEDULE = re.compile(
    r"\bhow (?:often|long|many days|many weeks|many hours|many minutes|much water)\b"
    r"|\b(?:when|what time|which days?|how much) (?:exactly )?(?:should|must|do i|can i)\b"
    r"|\b(?:watering|irrigation|spraying|planting)\s+(?:schedule|calendar|timetable|interval)\b"
    r"|\b(?:every|each)\s+(?:day|week|month|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b"
    r"|ಎಷ್ಟು\s+(?:ದಿನ|ಗಂಟೆ|ಬಾರಿ)|ಯಾವಾಗ\s+ನೀರು|ಎಷ್ಟು\s+ನೀರು|ನೀರಾವರಿ\s+ವೇಳಾಪಟ್ಟಿ", re.I,
)
FIELD_ACTION = re.compile(
    r"\b(?:water(?:ing)?|irrigat\w*|apply|reapply|plant(?:ing)?|spray\w*|sow\w*|fertili[sz]\w*|treat\w*|harvest\w*)\b"
    r"|ನೀರಾವರಿ|ನೀರು|ಬಿತ್ತ|ಸಿಂಪಡ|ಗೊಬ್ಬರ|ಕೊಯ್ಲು", re.I,
)
DECISION = re.compile(
    r"\b(?:should i|should we|must i|recommend|plan my|what should|can i)\b|ಮಾಡಬೇಕೆ|ಮಾಡಬೇಕೇ|ಬಿಡಬೇಕೇ|ಸಲಹೆ|ಮಾಡಬೇಕು", re.I,
)
SPECIFIC = re.compile(
    r"\b(?:my|our|today|tomorrow|tonight|next|this week|this month|precisely|exact(?:ly)?)\b|\b(?:[0-9]+\s*)?(?:acres?|hectares?)\b"
    r"|ನನ್ನ|ನಮ್ಮ|ಇಂದು|ನಾಳೆ|ಮುಂದಿನ|ಪ್ರತಿ\s+ದಿನ|ಎಕರೆ|ಹೆಕ್ಟೇರ್", re.I,
)
CONDITION = re.compile(r"\b(?:before|after|during|between|until|without|unless)\b", re.I)
REFERENCE_QUESTION = re.compile(r"^\s*(?:what|why|how)\b|(?:^|\s)(?:ಏನು|ಏಕೆ|ಯಾಕೆ|ಹೇಗೆ|ಯಾವುದು|ಯಾವ)(?=\W|$)", re.I)
UNCERTAIN_PREMISE = re.compile(
    r"\b(?:all|always|around|can't|cannot|entirely|every|except|if|instead|never|no|not|only|rather|should|solely|won't)\b"
    r"|ಇಲ್ಲ|ಅಲ್ಲ|ಮಾತ್ರ|ಯಾವಾಗಲೂ|ಪ್ರತಿ|ಇದ್ದರೆ", re.I,
)


def scope_issue(question: str) -> str | None:
    """Distinguish field decisions from questions about reference content."""
    if FIELD_ACTION.search(question) and (SCHEDULE.search(question) or (DECISION.search(question) and SPECIFIC.search(question))):
        return "field"
    return None


@dataclass(frozen=True)
class Claim:
    id: str
    text: str
    source: Source

    def evidence(self) -> dict:
        return {
            "id": self.id, "text": self.text, "source_id": self.source.id,
            "title": self.source.title, "url": self.source.url,
            "language": self.source.language, "page": self.source.page,
        }

    def citation(self) -> dict:
        return {**self.source.citation(), "excerpt": self.text}


def source_claims(source: Source) -> tuple[Claim, ...]:
    claims = []
    for sentence in SENTENCE_BOUNDARY.split(source.text.strip()):
        sentence = sentence.strip()
        if sentence:
            key = sha256(sentence.encode()).hexdigest()[:12]
            claims.append(Claim(f"{source.id}:{key}", sentence, source))
    return tuple(claims)


def focus_terms(text: str) -> set[str]:
    text = unicodedata.normalize("NFKC", text).casefold().replace("’", "'")
    text = re.sub(r"\b(?:can't|cannot|won't)\b", " not ", text)
    text = re.sub(r"n't\b", " not", text)
    text = re.sub(r"\b'(?:s|re|ve|d|ll|m)\b", "", text)
    for pattern, replacement in PHRASES:
        text = re.sub(pattern, replacement, text)
    words = WORD_BOUNDARY.split(text)
    result = set()
    for word in words:
        if not word or word in FILLERS or (len(word) == 1 and not word.isdecimal()):
            continue
        normalized = CANONICAL.get(word)
        if normalized is None:
            normalized = word.removesuffix("s") if word.isascii() and len(word) > 4 and not word.endswith("ss") else word
            normalized = CANONICAL.get(normalized, normalized)
        if normalized not in FILLERS:
            result.add(normalized)
    return result


def matching_terms(wanted: set[str], available: set[str]) -> set[str]:
    matched = wanted & available
    for value in wanted - matched:
        if len(value) >= 5 and any("\u0c80" <= char <= "\u0cff" for char in value):
            if any(len(other) >= 5 and (value.startswith(other) or other.startswith(value)) for other in available):
                matched.add(value)
    return matched


def one_typo(word: str, other: str) -> bool:
    if min(len(word), len(other)) < 5 or not (word.isascii() and other.isascii() and word.isalpha() and other.isalpha()):
        return False
    if len(word) == len(other):
        return sum(left != right for left, right in zip(word, other)) == 1
    if abs(len(word) - len(other)) != 1:
        return False
    longer, shorter = sorted((word, other), key=len, reverse=True)
    return any(longer[:index] + longer[index + 1:] == shorter for index in range(len(longer)))


@dataclass(frozen=True)
class Proof:
    candidates: tuple[Claim, ...]
    fallback: tuple[Claim, ...]
    target: set[str]
    matches: dict[str, set[str]]

    def exact_reference(self, question: str) -> bool:
        """Recover a direct single-fact lookup without relaxing contextual checks."""
        if len(self.fallback) != 1 or question.count("?") > 1 or not REFERENCE_QUESTION.search(question):
            return False
        if CONDITION.search(question) or UNCERTAIN_PREMISE.search(question):
            return False
        return focus_terms(question) <= focus_terms(self.fallback[0].text)

    def covers(self, claims: Sequence[Claim]) -> bool:
        if len(claims) != len(self.fallback):
            return False
        combined = set().union(*(self.matches[claim.id] for claim in claims))
        if not self.target <= combined:
            return False
        if len(claims) > 1:
            for index, claim in enumerate(claims):
                other = set().union(*(self.matches[item.id] for i, item in enumerate(claims) if i != index))
                if not ((self.matches[claim.id] & self.target) - other):
                    return False
        return True


def _proof(question: set[str], source: Source, single_condition: bool) -> Proof | None:
    claims = source_claims(source)
    if not claims:
        return None
    claim_terms = {claim.id: focus_terms(claim.text) for claim in claims}
    metadata = focus_terms(" ".join((source.title, *source.keywords)))
    available = metadata.union(*claim_terms.values())
    matched = matching_terms(question, available)
    missing = question - matched
    if len(missing) == 1 and len(matched) >= 2:
        unknown = next(iter(missing))
        corrections = {term for term in available if one_typo(unknown, term)}
        if len(corrections) == 1:
            question = matched | corrections
    body_matches = {key: matching_terms(question, original) for key, original in claim_terms.items()}
    body = set().union(*body_matches.values())
    if not body or (body | matching_terms(question, metadata)) != question:
        return None
    introductory_topic = focus_terms(source.keywords[0]) if source.keywords else set()
    target = body - matching_terms(question, introductory_topic) or body
    relevant = [claim for claim in claims if body_matches[claim.id] & target]
    relevant.sort(key=lambda claim: (len(body_matches[claim.id] & target), len(body_matches[claim.id])), reverse=True)
    max_claims = 1 if single_condition else 3
    for count in range(1, min(max_claims, len(relevant)) + 1):
        for subset in combinations(relevant, count):
            if target <= set().union(*(body_matches[claim.id] for claim in subset)):
                other = [claim for claim in relevant if claim not in subset]
                return Proof((*subset, *other)[:5], subset, target, body_matches)
    return None


def build_proof(question: str, language: str, sources: Sequence[Source]) -> Proof | None:
    """Require a single matching source to support the query's substantive terms."""
    query_terms = focus_terms(question)
    if not query_terms:
        return None
    single_condition = bool(CONDITION.search(question)) and question.count("?") <= 1
    for source in sources:
        if source.language == language:
            proof = _proof(query_terms, source, single_condition)
            if proof is not None:
                return proof
    return None
