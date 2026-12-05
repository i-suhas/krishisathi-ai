"""Bounded tools for arithmetic and current weather."""

import ast
import math
import operator
import re

import httpx


MATH_OPERATORS = {
    ast.Add: operator.add,
    ast.Sub: operator.sub,
    ast.Mult: operator.mul,
    ast.Div: operator.truediv,
    ast.Mod: operator.mod,
    ast.UAdd: operator.pos,
    ast.USub: operator.neg,
}
EXPRESSION = re.compile(r"(?<![\w.])[-+]?[\d.(][\d.()+*/%\s-]{1,90}[\d.)]")
ARITHMETIC = re.compile(r"calculate|compute|arithmetic|divided|multiply|calculator|ಲೆಕ್ಕ|ಎಷ್ಟು", re.I)
WATER_DEPTH = re.compile(r"(?<![\w.])(-?[0-9]+(?:\.[0-9]+)?)\s*(?:mm\b|millimet(?:er|re)s?\b|ಮಿಮೀ)", re.I)
FIELD_AREA = re.compile(r"(?<![\w.])(-?[0-9]+(?:\.[0-9]+)?)\s*(?:m²|m2\b|sq\.?\s*m\b|square\s*met(?:er|re)s?\b|ಚದರ\s*ಮೀಟರ್)", re.I)
WEATHER = re.compile(
    r"\b(?:current|latest|today(?:'s)?|live)\b.{0,30}\b(?:weather|temperature|forecast)\b"
    r"|\b(?:weather|temperature)\s+(?:in|at|for)\b|\bwhat(?:'s| is)\b.{0,20}\btemperature\b"
    r"|\b(?:weather|temperature)\b.{0,30}\b(?:today|right now)\b"
    r"|(?:ಈಗ|ಇಂದು|ಇಂದಿನ|ಪ್ರಸ್ತುತ).*?(?:ಹವಾಮಾನ|ತಾಪಮಾನ)",
    re.I,
)
CITIES = {
    "bengaluru": ("Bengaluru", 12.9716, 77.5946),
    "bangalore": ("Bengaluru", 12.9716, 77.5946),
    "ಬೆಂಗಳೂರು": ("Bengaluru", 12.9716, 77.5946),
    "mysuru": ("Mysuru", 12.2958, 76.6394),
    "mysore": ("Mysuru", 12.2958, 76.6394),
    "ಮೈಸೂರು": ("Mysuru", 12.2958, 76.6394),
    "mandya": ("Mandya", 12.5223, 76.8975),
    "ಮಂಡ್ಯ": ("Mandya", 12.5223, 76.8975),
    "dharwad": ("Dharwad", 15.4589, 75.0078),
    "ಧಾರವಾಡ": ("Dharwad", 15.4589, 75.0078),
    "shivamogga": ("Shivamogga", 13.9299, 75.5681),
    "ಶಿವಮೊಗ್ಗ": ("Shivamogga", 13.9299, 75.5681),
}


def _evaluate(node):
    if isinstance(node, ast.Constant) and type(node.value) in (int, float):
        result = node.value
    elif isinstance(node, ast.BinOp) and type(node.op) in MATH_OPERATORS:
        result = MATH_OPERATORS[type(node.op)](_evaluate(node.left), _evaluate(node.right))
    elif isinstance(node, ast.UnaryOp) and type(node.op) in MATH_OPERATORS:
        result = MATH_OPERATORS[type(node.op)](_evaluate(node.operand))
    else:
        raise ValueError("Use ordinary numbers and the operators +, -, *, /, %.")
    if not math.isfinite(result) or abs(result) > 1e12:
        raise ValueError("The calculator accepts results within ±1 trillion.")
    return result


def calculate(expression: str) -> str:
    """Evaluate a small arithmetic expression without executing Python code."""
    if len(expression) > 90:
        raise ValueError("Enter an expression under 90 characters.")
    try:
        value = _evaluate(ast.parse(expression, mode="eval").body)
    except (SyntaxError, ArithmeticError) as exc:
        raise ValueError("Use a valid expression without division by zero.") from exc
    return f"{float(value):.10g}"


def calculator_request(question: str) -> tuple[str, str | None, str | None] | None:
    question = question.translate(str.maketrans("×÷−೦೧೨೩೪೫೬೭೮೯", "*/-0123456789"))
    depth, area = WATER_DEPTH.search(question), FIELD_AREA.search(question)
    if depth and area:
        expression = f"{depth[1]} * {area[1]}"
        if depth[1].startswith("-") or area[1].startswith("-"):
            return expression, None, "L"
        try:
            return expression, calculate(expression), "L"
        except ValueError:
            return expression, None, "L"
    for candidate in EXPRESSION.finditer(question):
        expression = candidate.group().strip().rstrip(".")
        if not re.search(r"\d\s*\)?\s*[+*/%\-]", expression):
            continue
        if not (ARITHMETIC.search(question) or re.fullmatch(r"[\d.(+*/%\s)-]+[?=]?", question)):
            continue
        try:
            result = calculate(expression)
        except ValueError:
            return expression, None, None
        return expression, result, None
    return None


def requested_weather(question: str) -> tuple[str, float, float] | None:
    if not WEATHER.search(question):
        return None
    normalized = question.lower()
    return next((coordinates for city, coordinates in CITIES.items() if city in normalized), None)


def fetch_weather(location: tuple[str, float, float], client: httpx.Client) -> dict:
    name, latitude, longitude = location
    response = client.get(
        "https://api.open-meteo.com/v1/forecast",
        params={
            "latitude": latitude,
            "longitude": longitude,
            "current": "temperature_2m,precipitation,wind_speed_10m",
            "timezone": "Asia/Kolkata",
        },
        timeout=5.0,
    )
    response.raise_for_status()
    current = response.json()["current"]
    return {
        "city": name,
        "temperature_c": float(current["temperature_2m"]),
        "precipitation_mm": float(current["precipitation"]),
        "wind_kmh": float(current["wind_speed_10m"]),
        "time": str(current["time"])[:30],
    }
