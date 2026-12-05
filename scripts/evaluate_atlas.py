"""Exercise a running Nela Atlas API and report the observed behavior."""

import argparse
from collections import Counter
from decimal import Decimal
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


def validate_response(case, response, sources):
    issues = []
    status = response.get("status")
    model_unavailable = case.get("requires_model") and status == "model_unavailable"
    if model_unavailable:
        issues.append("Ollama did not return a generated answer")
    elif status != case["status"]:
        issues.append(f"expected status {case['status']}, received {status!r}")
    if response.get("language") != case["expected_language"]:
        issues.append(f"expected response language {case['expected_language']}")

    answer = response.get("answer")
    if not isinstance(answer, str) or not answer.strip():
        issues.append("missing answer text")
        answer = ""
    if case["expected_language"] == "kn" and not KANNADA_LETTER.search(answer):
        issues.append("expected Kannada script in answer")
    expected_terms = case.get("answer_contains_any", [])
    if not model_unavailable and expected_terms and not any(
        term.casefold() in answer.casefold() for term in expected_terms
    ):
        issues.append(f"expected one answer term from {expected_terms}")

    citations = response.get("citations")
    if not isinstance(citations, list):
        issues.append("expected a citations list")
        citations = []
    if citations and case.get("no_citations"):
        issues.append("expected an empty citations list")
    cited_ids = set()
    for citation in citations:
        citation_id = citation.get("id") if isinstance(citation, dict) else None
        if not isinstance(citation_id, str) or citation_id not in sources:
            issues.append(f"unknown citation ID {citation_id!r}")
            continue
        source = sources[citation_id]
        if citation.get("url") != source["url"]:
            issues.append(f"citation {citation_id} has an unexpected source URL")
        else:
            cited_ids.add(citation_id)
    expected_ids = set(case.get("citation_any_of", []))
    if expected_ids and not expected_ids.intersection(cited_ids):
        issues.append(f"expected a citation from {sorted(expected_ids)}")

    if case.get("requires_model") and not model_unavailable and (
        response.get("provider") != "ollama" or not response.get("model")
    ):
        issues.append("expected a named Ollama model in the response")
    if case.get("tool_name"):
        entries = response.get("tools")
        if not isinstance(entries, list) or not any(
            isinstance(tool, dict) and tool.get("name") == case["tool_name"] and tool.get("status") == "success"
            for tool in entries
        ):
            issues.append(f"missing successful tool call for {case['tool_name']}")
    if "number" in case and Decimal(case["number"]) not in map(Decimal, NUMBER.findall(answer)):
        issues.append(f"expected calculated result {case['number']}")
    return issues, sorted(cited_ids), bool(expected_ids.intersection(cited_ids))


def evaluate_case(url, timeout, case, sources):
    started = time.perf_counter()
    result = {"id": case["id"], "expects_model": bool(case.get("requires_model"))}
    try:
        response = request_json(
            url, timeout, {"question": case["question"], "language": case["language"]}
        )
        issues, citations, expected_citation_found = validate_response(case, response, sources)
        result.update(
            status=response.get("status"),
            provider=response.get("provider"),
            model=response.get("model"),
            answer_mode=response.get("answer_mode"),
            citations=citations,
            expected_citation_found=expected_citation_found,
            issues=issues,
        )
        tools = response.get("tools")
        if case.get("tool_name") and isinstance(tools, list):
            result["tools"] = [
                {"name": tool.get("name"), "origin": tool.get("origin")}
                for tool in tools if isinstance(tool, dict)
            ]
        if case.get("requires_model") and result["status"] == "model_unavailable" and len(issues) == 1:
            result["outcome"] = "unavailable"
        else:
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
    if report["not_run"]:
        print(f"Stopped after a timeout: {report['not_run']} cases pending")
    print(f"Model-backed answers: {report['model']['answered']}/{report['model']['attempted']}")
    print(f"Expected source found: {report['model']['expected_sources_found']}/{report['model']['attempted']}")
    print(f"Model-backed answer modes: {json.dumps(report['model']['answer_modes'])}")
    for label, timing in report["http_latency"].items():
        print(f"HTTP latency {label}: {json.dumps(timing)}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-url", default="http://127.0.0.1:3000")
    parser.add_argument("--timeout", type=float, default=120, help="Timeout per request in seconds")
    parser.add_argument("--case", action="append", help="Run a named fixture. Repeat to select multiple.")
    parser.add_argument("--json", action="store_true", help="Print machine-readable results")
    args = parser.parse_args()
    if not math.isfinite(args.timeout) or args.timeout <= 0:
        parser.error("--timeout must be positive and finite")

    cases = json.loads((DATA_DIR / "eval_cases.json").read_text(encoding="utf-8"))["cases"]
    sources = {
        doc["id"]: doc for doc in json.loads((DATA_DIR / "knowledge.json").read_text(encoding="utf-8"))["documents"]
    }
    if args.case:
        requested = set(args.case)
        unknown = requested.difference(case["id"] for case in cases)
        if unknown:
            parser.error(f"Unknown cases: {', '.join(sorted(unknown))}")
        cases = [case for case in cases if case["id"] in requested]

    base = args.base_url.rstrip("/")
    results = []
    for case in cases:
        result = evaluate_case(f"{base}/api/chat", args.timeout, case, sources)
        results.append(result)
        if not args.json:
            print_case(result)
        if result["status"] == "timeout":
            break
    try:
        health = request_json(f"{base}/api/health", min(args.timeout, 10))
    except (OSError, ValueError) as exc:
        health = {"error": error_message(exc)}

    model_cases = [case for case in results if case["expects_model"]]
    model_answers = [
        case for case in model_cases if case["status"] == "answered" and case.get("provider") == "ollama"
    ]
    outcomes = dict(Counter(case["outcome"] for case in results))
    http_responses = [case for case in results if case["status"] not in {"timeout", "transport_error"}]
    report = {
        "health": health,
        "outcomes": outcomes,
        "not_run": len(cases) - len(results),
        "model": {
            "attempted": len(model_cases),
            "answered": len(model_answers),
            "answer_modes": dict(Counter(case.get("answer_mode") for case in model_answers)),
            "expected_sources_found": sum(case.get("expected_citation_found", False) for case in model_cases),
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
