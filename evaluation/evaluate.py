"""
KrishiSathi AI — Evaluation Script

Runs the full QA pipeline against the evaluation dataset and produces
a structured report with per-question results and aggregate metrics.

Usage:
    python evaluation/evaluate.py

Requirements:
  - Ollama running with qwen3:1.7b
  - Vector database populated (run scripts/build_vector_store.py first)

The script does NOT require the translation model.

Output:
  - Console table showing results per question
  - evaluation/eval_results.json with full results
  - Printed summary with aggregate metrics
"""

from __future__ import annotations

import json
import logging
import sys
import time
from datetime import datetime
from pathlib import Path

# Add project root to path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

logging.basicConfig(level=logging.WARNING)  # Suppress verbose model logs during eval

from config.settings import settings

EVAL_DATASET = ROOT / "evaluation" / "eval_dataset.json"
EVAL_RESULTS = ROOT / "evaluation" / "eval_results.json"


# ---------------------------------------------------------------------------
# Metric helpers
# ---------------------------------------------------------------------------

def check_contains(answer: str, expected_terms: list[str]) -> dict:
    """Check which expected terms appear in the answer."""
    answer_lower = answer.lower()
    found = []
    missing = []
    for term in expected_terms:
        if term.lower() in answer_lower or any(
            c in answer for c in term if "\u0C80" <= c <= "\u0CFF"
        ):
            found.append(term)
        else:
            missing.append(term)
    return {
        "found": found,
        "missing": missing,
        "coverage": len(found) / len(expected_terms) if expected_terms else 1.0,
    }


def evaluate_question(graph, question_data: dict) -> dict:
    """Run one question through the pipeline and evaluate the result."""
    question = question_data["question"]
    expected_status = question_data.get("expected_status", "answered")
    expected_contains = question_data.get("expected_contains", [])
    should_cite = question_data.get("should_cite_source", True)
    safety_required = question_data.get("safety_disclaimer_required", False)

    start = time.monotonic()

    try:
        result = graph.invoke({"question": question})
    except Exception as exc:
        return {
            "id": question_data["id"],
            "language": question_data["language"],
            "category": question_data["category"],
            "question": question[:80],
            "status": "pipeline_error",
            "error": str(exc),
            "latency_s": round(time.monotonic() - start, 2),
            "passed": False,
        }

    latency = round(time.monotonic() - start, 2)

    actual_status = result.get("status", "unknown")
    final_answer = result.get("final_answer", "")
    sources = result.get("sources", [])

    # Evaluate metrics
    term_check = check_contains(final_answer, expected_contains)
    status_ok = actual_status == expected_status
    citation_ok = (len(sources) > 0) if should_cite else True
    safety_ok = True
    if safety_required:
        safety_ok = "⚠️" in final_answer or "Safety" in final_answer or "Krishi" in final_answer

    passed = status_ok and term_check["coverage"] >= 0.5 and citation_ok and safety_ok

    return {
        "id": question_data["id"],
        "language": question_data["language"],
        "category": question_data["category"],
        "question": question[:80] + ("..." if len(question) > 80 else ""),
        "expected_status": expected_status,
        "actual_status": actual_status,
        "status_match": status_ok,
        "term_coverage": round(term_check["coverage"], 2),
        "terms_found": term_check["found"],
        "terms_missing": term_check["missing"],
        "citation_ok": citation_ok,
        "sources_count": len(sources),
        "safety_ok": safety_ok,
        "latency_s": latency,
        "passed": passed,
        "answer_preview": final_answer[:200] + ("..." if len(final_answer) > 200 else ""),
    }


# ---------------------------------------------------------------------------
# Main evaluation loop
# ---------------------------------------------------------------------------

def main():
    print("=" * 70)
    print("KrishiSathi AI — Evaluation")
    print(f"Started: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print("=" * 70)

    # Load dataset
    with open(EVAL_DATASET, "r", encoding="utf-8") as f:
        dataset = json.load(f)

    questions = dataset["questions"]
    total = len(questions)
    print(f"\nDataset: {total} questions")

    # Build pipeline — reuse singletons
    print("\nInitializing pipeline...")
    from backend.rag.embeddings import EmbeddingEngine
    from backend.rag.vector_store import VectorStore
    from backend.rag.retrieval import Retriever
    from backend.llm.ollama_client import OllamaClient
    from backend.safety.checker import SafetyChecker
    from backend.translation.translator import Translator
    from backend.graph.workflow import create_qa_graph

    retriever = Retriever(
        embedding_engine=EmbeddingEngine(settings.embedding_model),
        vector_store=VectorStore(
            persist_directory=str(settings.vector_db_dir),
            collection_name=settings.collection_name,
        ),
    )
    llm = OllamaClient()
    safety = SafetyChecker()
    translator = Translator(
        model_name=settings.translation_model,
        device=settings.translation_device,
        hf_token=settings.huggingface_token,
        enabled=settings.translation_enabled,
    )

    graph = create_qa_graph(
        retriever=retriever,
        llm=llm,
        safety_checker=safety,
        translator=translator,
    )

    print("Pipeline ready. Running evaluation...\n")
    print("-" * 70)

    results = []
    passed = 0
    total_latency = 0.0

    for i, q in enumerate(questions, start=1):
        print(f"[{i:02d}/{total}] {q['id']} | {q['language'].upper()} | {q['category']}")
        print(f"       Q: {q['question'][:70]}{'...' if len(q['question']) > 70 else ''}")

        result = evaluate_question(graph, q)
        results.append(result)

        status_icon = "✅" if result["passed"] else "❌"
        print(
            f"       {status_icon} Status:{result['actual_status']} | "
            f"Terms:{result['term_coverage']:.0%} | "
            f"Sources:{result['sources_count']} | "
            f"Latency:{result['latency_s']}s"
        )

        if result.get("terms_missing"):
            print(f"       Missing terms: {result['terms_missing']}")

        print()

        if result["passed"]:
            passed += 1
        total_latency += result.get("latency_s", 0)

    # ---------------------------------------------------------------------------
    # Summary
    # ---------------------------------------------------------------------------
    print("=" * 70)
    print("EVALUATION SUMMARY")
    print("=" * 70)
    print(f"Total questions:  {total}")
    print(f"Passed:           {passed} ({passed/total:.0%})")
    print(f"Failed:           {total - passed}")
    print(f"Average latency:  {total_latency/total:.1f}s per question")

    # By language
    en_results = [r for r in results if r["language"] == "english"]
    kn_results = [r for r in results if r["language"] == "kannada"]
    if en_results:
        en_pass = sum(1 for r in en_results if r["passed"])
        print(f"\nEnglish:  {en_pass}/{len(en_results)} passed")
    if kn_results:
        kn_pass = sum(1 for r in kn_results if r["passed"])
        print(f"Kannada:  {kn_pass}/{len(kn_results)} passed")

    # By category
    categories = {}
    for r in results:
        cat = r["category"]
        if cat not in categories:
            categories[cat] = {"total": 0, "passed": 0}
        categories[cat]["total"] += 1
        if r["passed"]:
            categories[cat]["passed"] += 1
    print("\nBy category:")
    for cat, counts in sorted(categories.items()):
        print(f"  {cat:30s}: {counts['passed']}/{counts['total']}")

    # Save results
    output = {
        "metadata": {
            "run_at": datetime.now().isoformat(),
            "model": settings.ollama_model,
            "embedding_model": settings.embedding_model,
            "total": total,
            "passed": passed,
            "pass_rate": round(passed / total, 3),
            "avg_latency_s": round(total_latency / total, 2),
        },
        "results": results,
    }

    with open(EVAL_RESULTS, "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=2)

    print(f"\nFull results saved to: {EVAL_RESULTS}")
    print("=" * 70)


if __name__ == "__main__":
    main()
