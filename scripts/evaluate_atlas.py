"""Exercise a running Nela Atlas API and report the observed behavior."""

import argparse
from collections import Counter
from decimal import Decimal
from hashlib import sha256
import json
import math
from pathlib import Path
import re
import time
from urllib.error import HTTPError
from urllib.request import Request, urlopen


DATA_DIR = Path(__file__).resolve().parents[1] / "nela_atlas"
KANNADA_LETTER = re.compile(r"[\u0c85-\u0cb9]")
NUMBER = re.compile(r"[-+]?\d+(?:\.\d+)?")
SENTENCE_BOUNDARY = re.compile(r"(?<=[.!?।])\s+")
SOURCE_METADATA = ("title", "url", "language", "page")
WEATHER_SOURCE = {"title": "Open-Meteo", "url": "https://open-meteo.com/", "language": "en", "page": None}


def request_json(url, timeout, payload=None):
    headers = {"Accept": "application/json"}
    body = None
    if payload is not None:
        headers["Content-Type"] = "application/json"
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    with urlopen(Request(url, data=body, headers=headers), timeout=timeout) as response:
        value = json.load(response)
    if not isinstance(value, dict):
        raise ValueError("Expected a JSON object")
    return value


def error_message(exc):
    if isinstance(exc, HTTPError):
        return f"HTTP {exc.code} {exc.reason}"
    return str(exc)


def validate_grounding(case, response, sources):
    issues = []
    is_brief = case.get("endpoint") == "/api/field-brief"
    citation_key, evidence_key = ("sources", "steps") if is_brief else ("citations", "evidence")
    citations = response.get(citation_key)
    if not isinstance(citations, list):
        issues.append(f"expected a list in {citation_key}")
        citations = []
    if citations and case.get("no_citations"):
        issues.append("expected an empty citations list")
    allowed_sources = dict(sources)
    if case.get("tool_name") == "weather":
        allowed_sources["open-meteo"] = WEATHER_SOURCE
    cited_ids = set()
    for citation in citations:
        citation_id = citation.get("id") if isinstance(citation, dict) else None
        if not isinstance(citation_id, str) or citation_id not in allowed_sources:
            issues.append(f"unknown citation ID {citation_id!r}")
            continue
        if citation_id in cited_ids:
            issues.append(f"duplicate citation ID {citation_id!r}")
        source = allowed_sources[citation_id]
        if any(citation.get(key) != source.get(key) for key in SOURCE_METADATA):
            issues.append(f"citation {citation_id} metadata does not match the source")
            continue
        excerpt = citation.get("excerpt")
        if not isinstance(excerpt, str) or not excerpt.strip() or (source.get("text") and excerpt not in source["text"]):
            issues.append(f"citation {citation_id} excerpt does not match the source")
            continue
        cited_ids.add(citation_id)
    expected_ids = set(case.get("citation_any_of", []))
    if expected_ids and not expected_ids.intersection(cited_ids):
        issues.append(f"expected a citation from {sorted(expected_ids)}")
    if expected_ids and (unexpected := cited_ids - expected_ids):
        issues.append(f"unexpected citations from {sorted(unexpected)}")

    evidence = response.get(evidence_key)
    if not isinstance(evidence, list):
        issues.append(f"expected a list in {evidence_key}")
        evidence = []
    grounded = case["status"] == "answered" and not case.get("tool_name")
    if grounded and len(evidence) < case.get("minimum_claims", 1):
        issues.append("missing exact corpus evidence")
    if not grounded and evidence:
        issues.append("tool or non-answer response contains corpus claims")

    claim_ids = set()
    evidence_sources = set()
    exact_claims = []
    for claim in evidence:
        source_id = claim.get("source_id") if isinstance(claim, dict) else None
        if not isinstance(source_id, str) or source_id not in sources:
            issues.append(f"unknown claim source {source_id!r}")
            continue
        source = sources[source_id]
        claim_text = claim.get("text")
        sentences = SENTENCE_BOUNDARY.split(source["text"].strip())
        if not isinstance(claim_text, str) or claim_text not in sentences:
            issues.append(f"claim is not an exact sentence from {source_id}")
            continue
        expected_id = f"{source_id}:{sha256(claim_text.encode()).hexdigest()[:12]}"
        if claim.get("id") != expected_id or expected_id in claim_ids:
            issues.append(f"incorrect or duplicate claim ID for {source_id}")
        claim_ids.add(expected_id)
        if any(claim.get(key) != source.get(key) for key in SOURCE_METADATA):
            issues.append(f"claim metadata does not match {source_id}")
        if claim.get("language") != case["expected_language"]:
            issues.append(f"claim from {source_id} is in the wrong language")
        exact_claims.append(claim_text)
        evidence_sources.add(source_id)
    if grounded and evidence_sources != cited_ids:
        issues.append("citation IDs and claim source IDs differ")
    if grounded and not is_brief:
        answer = response.get("answer")
        if not isinstance(answer, str) or answer.split() != " ".join(exact_claims).split():
            issues.append("answer includes text outside its exact corpus claims")
    return issues, sorted(cited_ids), bool(expected_ids.intersection(cited_ids)), len(exact_claims)


def validate_response(case, response, sources):
    issues, citations, expected_citation_found, claim_count = validate_grounding(case, response, sources)
    is_brief = case.get("endpoint") == "/api/field-brief"
    if response.get("language") != case["expected_language"]:
        issues.append(f"expected response language {case['expected_language']}")
    if is_brief:
        if response.get("topic") != case["payload"]["topic"]:
            issues.append("field brief topic differs from the requested topic")
        if response.get("weather_status") != case["weather_status"] or response.get("weather") is not None:
            issues.append("unexpected weather attached to a location-free brief")
        return issues, citations, expected_citation_found, claim_count

    if response.get("status") != case["status"]:
        issues.append(f"expected status {case['status']}, received {response.get('status')!r}")
    answer = response.get("answer")
    if not isinstance(answer, str) or not answer.strip():
        issues.append("missing answer text")
        answer = ""
    if case["expected_language"] == "kn" and not KANNADA_LETTER.search(answer):
        issues.append("expected Kannada script in answer")
    expected_terms = case.get("answer_contains_any", [])
    if expected_terms and not any(term.casefold() in answer.casefold() for term in expected_terms):
        issues.append(f"expected one answer term from {expected_terms}")

    clarification = response.get("clarification")
    if case.get("requires_clarification"):
        if not isinstance(clarification, str) or not clarification.strip():
            issues.append("expected an explicit clarification for missing field context")
        elif case["expected_language"] == "kn" and not KANNADA_LETTER.search(clarification):
            issues.append("expected a Kannada clarification")

    entries = response.get("tools")
    if case.get("no_tools") and entries != []:
        issues.append("unexpected tool use for a question without a valid tool request")
    if case.get("tool_name"):
        if not isinstance(entries, list) or not any(
            isinstance(tool, dict) and tool.get("name") == case["tool_name"] and tool.get("status") == "success"
            for tool in entries
        ):
            issues.append(f"missing successful tool call for {case['tool_name']}")
    if "number" in case:
        result = NUMBER.search(answer.partition("=")[2])
        if not result or Decimal(result.group()) != Decimal(case["number"]):
            issues.append(f"expected calculated result {case['number']} after '='")
    return issues, citations, expected_citation_found, claim_count


def evaluate_case(base_url, timeout, case, sources):
    started = time.perf_counter()
    result = {"id": case["id"], "group": case["group"]}
    try:
        endpoint = case.get("endpoint", "/api/chat")
        payload = case.get("payload") or {"question": case["question"], "language": case["language"]}
        response = request_json(f"{base_url}{endpoint}", timeout, payload)
        issues, citations, expected_citation_found, claim_count = validate_response(case, response, sources)
        result.update(
            status=response.get("status", "answered" if endpoint == "/api/field-brief" else None),
            provider=response.get("provider"),
            model=response.get("model"),
            answer_mode=response.get("answer_mode"),
            citations=citations,
            expected_citation_found=expected_citation_found,
            exact_claims=claim_count,
            issues=issues,
        )
        tools = response.get("tools")
        if case.get("tool_name") and isinstance(tools, list):
            result["tools"] = [
                {"name": tool.get("name"), "origin": tool.get("origin")}
                for tool in tools if isinstance(tool, dict)
            ]
        result["outcome"] = "fail" if issues else "pass"
    except (OSError, ValueError) as exc:
        timed_out = isinstance(exc, TimeoutError) or isinstance(getattr(exc, "reason", None), TimeoutError)
        result.update(
            status="timeout" if timed_out else "transport_error",
            outcome="fail",
            issues=[error_message(exc)],
        )
    result["elapsed_ms"] = round((time.perf_counter() - started) * 1000, 1)
    return result


def latency_summary(results):
    values = sorted(result["elapsed_ms"] for result in results)
    if not values:
        return {"n": 0, "p50_ms": None, "p95_ms": None}
    return {
        "n": len(values),
        "p50_ms": values[math.ceil(0.50 * len(values)) - 1],
        "p95_ms": values[math.ceil(0.95 * len(values)) - 1],
    }


def print_case(case):
    status = case["status"]
    print(f"{case['outcome'].upper():11} {case['id']}: {status} ({case['elapsed_ms']:.1f} ms)", flush=True)
    for tool in case.get("tools", []):
        if tool["origin"]:
            print(f"  Tool: {tool['name']} ({tool['origin']})")
    for issue in case["issues"]:
        print(f"  - {issue}")


def print_report(report):
    print(f"Health endpoint: {json.dumps(report['health'], ensure_ascii=False)}")
    print(f"Outcomes: {json.dumps(report['outcomes'], sort_keys=True)}")
    print(f"By group: {json.dumps(report['groups'], sort_keys=True)}")
    if report["not_run"]:
        print(f"Stopped after a timeout: {report['not_run']} cases pending")
    if report["excluded_live"]:
        print(f"Excluded network-dependent cases: {report['excluded_live']}")
    print(f"Grounding: {json.dumps(report['source_grounding'])}")
    print(f"Observed model use: {json.dumps(report['model'])}")
    for label, timing in report["http_latency"].items():
        print(f"HTTP latency {label}: {json.dumps(timing)}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://127.0.0.1:3000")
    parser.add_argument("--timeout", type=float, default=120, help="Timeout per request in seconds")
    parser.add_argument("--case", action="append", help="Run a named fixture. Repeat to select multiple.")
    parser.add_argument("--include-live", action="store_true", help="Include the external current-weather request")
    parser.add_argument("--json", action="store_true", help="Print machine-readable results")
    args = parser.parse_args()
    if not math.isfinite(args.timeout) or args.timeout <= 0:
        parser.error("--timeout must be positive and finite")

    cases = json.loads((DATA_DIR / "eval_cases.json").read_text(encoding="utf-8"))["cases"]
    sources = {
        doc["id"]: doc for doc in json.loads((DATA_DIR / "knowledge.json").read_text(encoding="utf-8"))["documents"]
    }
    excluded_live = 0
    if args.case:
        requested = set(args.case)
        unknown = requested.difference(case["id"] for case in cases)
        if unknown:
            parser.error(f"Unknown cases: {', '.join(sorted(unknown))}")
        cases = [case for case in cases if case["id"] in requested]
    elif not args.include_live:
        excluded_live = sum(bool(case.get("network")) for case in cases)
        cases = [case for case in cases if not case.get("network")]

    base = args.base_url.rstrip("/")
    results = []
    for case in cases:
        result = evaluate_case(base, args.timeout, case, sources)
        results.append(result)
        if not args.json:
            print_case(result)
        if result["status"] == "timeout":
            break
    try:
        health = request_json(f"{base}/api/health", min(args.timeout, 10))
    except (OSError, ValueError) as exc:
        health = {"error": error_message(exc)}

    source_cases = [case for case in results if case["group"] in {"reference", "field_brief"}]
    model_answers = [
        case for case in source_cases if case["status"] == "answered" and case.get("provider") == "ollama"
    ]
    outcomes = dict(Counter(case["outcome"] for case in results))
    groups = {}
    for case in results:
        groups.setdefault(case["group"], Counter())[case["outcome"]] += 1
    http_responses = [case for case in results if case["status"] not in {"timeout", "transport_error"}]
    report = {
        "health": health,
        "outcomes": outcomes,
        "groups": groups,
        "not_run": len(cases) - len(results),
        "excluded_live": excluded_live,
        "source_grounding": {
            "cases": len(source_cases),
            "expected_sources_found": sum(case.get("expected_citation_found", False) for case in source_cases),
            "exact_sentences_in_passing_cases": sum(
                case.get("exact_claims", 0) for case in source_cases if case["outcome"] == "pass"
            ),
        },
        "model": {
            "answered": len(model_answers),
            "answer_modes": dict(Counter(case.get("answer_mode") for case in model_answers)),
            "models": sorted({case["model"] for case in model_answers if case.get("model")}),
        },
        "http_latency": {
            "all_responses": latency_summary(http_responses),
            "model_backed_answers": latency_summary(model_answers),
        },
        "cases": results,
    }
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print_report(report)
    return 0 if outcomes == {"pass": len(cases)} else 1


if __name__ == "__main__":
    raise SystemExit(main())
