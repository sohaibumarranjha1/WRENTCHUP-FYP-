"""Clean Flask AI service for the MiniLM vehicle semantic assistant."""

from __future__ import annotations

import json
import logging
import os
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List

from flask import Flask, jsonify, request
from flask_cors import CORS

from semantic_service import build_assistant


logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
LOGGER = logging.getLogger(__name__)

APP = Flask(__name__)
CORS(APP)

ROOT_DIR = Path(__file__).resolve().parent
ASSISTANT = build_assistant(ROOT_DIR)


def _format_result(result: Dict[str, Any], user_type: str, user_id: str) -> Dict[str, Any]:
    response = {
        "response": result["response"],
        "confidence": round(float(result["confidence"]), 4),
        "intent": result["intent"],
        "entities": result.get("entities", []),
        "ner_entities": result.get("ner_entities"),
        "severity": result.get("severity", "unknown"),
        "language": result.get("language", "en"),
        "vehicle_detected": result.get("vehicle_detected", "unknown"),
        "vehicle_model": result.get("vehicle_model"),
        "preprocessed_text": result.get("preprocessed_text", ""),
        "source": result.get("source", "semantic_search"),
        "timestamp": result.get("timestamp", datetime.now().isoformat()),
        "user_type": user_type,
        "user_id": user_id,
    }
    if result.get("top_matches"):
        response["top_matches"] = result["top_matches"]
    return response


def _parse_history(payload: Dict[str, Any]) -> List[Dict[str, Any]]:
    history = payload.get("history")
    if history is None:
        history = payload.get("conversation_history")
    if history is None:
        history = payload.get("messages")
    return history if isinstance(history, list) else []


@APP.route("/health", methods=["GET"])
def health() -> Any:
    return jsonify(
        {
            "service": "Wrentchup MiniLM Vehicle Semantic Assistant",
            "status": "healthy",
            "timestamp": datetime.now().isoformat(),
            "model_loaded": ASSISTANT.model is not None,
            "dataset_size": len(ASSISTANT.dataset),
            "faiss_loaded": ASSISTANT.faiss_available,
            "index_metric": ASSISTANT.index_metric_name,
        }
    ), 200


@APP.route("/api/chat/message", methods=["POST"])
def chat_message() -> Any:
    payload = request.get_json(silent=True) or {}
    message = str(payload.get("message") or payload.get("text") or "").strip()
    if not message:
        return jsonify({"error": "Missing message field"}), 400

    user_type = str(payload.get("userType") or payload.get("user_type") or "customer")
    user_id = str(payload.get("userId") or payload.get("user_id") or "anonymous")
    history = _parse_history(payload)

    result = ASSISTANT.answer(message, user_type=user_type, history=history, use_cache=True)
    response = _format_result(result, user_type=user_type, user_id=user_id)
    if history:
        response["conversation_turns"] = len(history)
    return jsonify(response), 200


@APP.route("/api/chat/batch", methods=["POST"])
def batch_chat() -> Any:
    payload = request.get_json(silent=True) or {}
    messages = payload.get("messages", [])
    if not isinstance(messages, list) or not messages:
        return jsonify({"error": "Messages must be a non-empty list"}), 400

    results = []
    for msg in messages:
        text = str(msg.get("message") if isinstance(msg, dict) else msg).strip()
        if not text:
            continue
        result = ASSISTANT.answer(text, use_cache=True)
        results.append(
            {
                "message": text,
                "intent": result["intent"],
                "confidence": round(float(result["confidence"]), 4),
                "response": result["response"],
                "language": result.get("language", "en"),
            }
        )
    return jsonify({"count": len(results), "results": results, "timestamp": datetime.now().isoformat()}), 200


@APP.route("/api/intents", methods=["GET"])
def get_intents() -> Any:
    intents = [intent for intent, _ in ASSISTANT.RANKED_INTENTS]
    return jsonify({"intents": intents, "count": len(intents), "timestamp": datetime.now().isoformat()}), 200


@APP.route("/api/cache/stats", methods=["GET"])
def cache_stats() -> Any:
    return jsonify({"cache_stats": ASSISTANT.cache_stats(), "timestamp": datetime.now().isoformat()}), 200


@APP.route("/api/cache/clear", methods=["POST"])
def clear_cache() -> Any:
    ASSISTANT.clear_cache()
    return jsonify({"message": "Cache cleared successfully", "timestamp": datetime.now().isoformat()}), 200


@APP.route("/api/similar-queries", methods=["POST"])
def similar_queries() -> Any:
    payload = request.get_json(silent=True) or {}
    query = str(payload.get("query") or "").strip()
    if not query:
        return jsonify({"error": "Query required"}), 400

    matches = ASSISTANT.get_similar_queries(query, threshold=0.55, top_k=5)
    return jsonify(
        {
            "query": query,
            "similar_count": len(matches),
            "similar_queries": [
                {"query": item["question"], "answer": item["answer"], "similarity": item["score"]}
                for item in matches
            ],
            "timestamp": datetime.now().isoformat(),
        }
    ), 200


@APP.route("/api/test/sample-queries", methods=["GET"])
def sample_queries() -> Any:
    tests = [
        "meri gari heat ho rahi hai",
        "car engine knocking issue",
        "book appointment please",
        "How much is oil change?",
        "brake pedal soft hai",
        "AC not cooling properly",
        "emergency breakdown help",
        "gari start nahi ho rahi",
        "what to write in issue posting",
    ]
    results = []
    for query in tests:
        result = ASSISTANT.answer(query, use_cache=False)
        results.append(
            {
                "query": query,
                "intent": result["intent"],
                "confidence": round(float(result["confidence"]), 4),
                "language": result.get("language", "en"),
                "response": result["response"][:180] + ("..." if len(result["response"]) > 180 else ""),
            }
        )
    return jsonify({"count": len(results), "results": results, "timestamp": datetime.now().isoformat()}), 200


@APP.route("/api/docs", methods=["GET"])
def docs() -> Any:
    return jsonify(
        {
            "service": "Wrentchup MiniLM Vehicle Semantic Assistant",
            "version": "2.0.0",
            "model": "all-MiniLM-L6-v2",
            "endpoints": {
                "POST /api/chat/message": "Single chat message",
                "POST /api/chat/batch": "Batch message processing",
                "GET /api/intents": "List intents",
                "GET /api/cache/stats": "Cache statistics",
                "POST /api/cache/clear": "Clear cache",
                "POST /api/similar-queries": "Find similar knowledge-base queries",
                "GET /api/test/sample-queries": "Smoke test examples",
                "GET /api/model/status": "Model status",
                "POST /api/model/reload": "Reload model",
                "GET /health": "Health check",
            },
        }
    ), 200


@APP.route("/api/model/status", methods=["GET"])
def model_status() -> Any:
    return jsonify(
        {
            "model_path": str(ASSISTANT.model_dir),
            "model_loaded": ASSISTANT.model is not None,
            "dataset_loaded": len(ASSISTANT.dataset),
            "faiss_loaded": ASSISTANT.faiss_available,
            "index_metric": ASSISTANT.index_metric_name,
            "timestamp": datetime.now().isoformat(),
        }
    ), 200


@APP.route("/api/model/reload", methods=["POST"])
def model_reload() -> Any:
    ASSISTANT.reload()
    return jsonify(
        {
            "message": "Model reloaded",
            "model_loaded": ASSISTANT.model is not None,
            "dataset_loaded": len(ASSISTANT.dataset),
            "faiss_loaded": ASSISTANT.faiss_available,
            "timestamp": datetime.now().isoformat(),
        }
    ), 200


@APP.errorhandler(404)
def not_found(error: Any) -> Any:  # noqa: ANN401
    return jsonify({"error": "Endpoint not found", "message": "Use GET /api/docs for API documentation"}), 404


@APP.errorhandler(500)
def server_error(error: Any) -> Any:  # noqa: ANN401
    LOGGER.error("Server error: %s", error, exc_info=True)
    return jsonify({"error": "Internal server error", "timestamp": datetime.now().isoformat()}), 500


def create_app() -> Flask:
    return APP


def run_bootstrap_tests() -> Dict[str, Any]:
    """Lightweight startup checks so we can verify loading, search, Roman Urdu, and issue-post flows."""
    checks = ASSISTANT.self_test()
    tests = checks.get("tests", {})
    summary = {
        "model_loaded": checks.get("model_loaded", False),
        "dataset_loaded": checks.get("dataset_loaded", 0),
        "faiss_loaded": checks.get("faiss_loaded", False),
        "roman_urdu_intent": tests.get("roman_urdu", {}).get("intent"),
        "issue_post_intent": tests.get("issue_post", {}).get("intent"),
        "engine_intent": tests.get("engine", {}).get("intent"),
        "cooling_intent": tests.get("cooling", {}).get("intent"),
        "out_of_scope_intent": tests.get("out_of_scope", {}).get("intent"),
    }
    LOGGER.info("Startup checks: %s", json.dumps(summary, ensure_ascii=False))
    return summary


if __name__ == "__main__":
    print("=" * 70)
    print("Wrentchup MiniLM Vehicle Semantic Assistant API")
    print("=" * 70)
    print(f"Model directory: {ASSISTANT.model_dir}")
    print(f"Dataset items: {len(ASSISTANT.dataset)}")
    print(f"FAISS loaded: {ASSISTANT.faiss_available}")
    print(f"Index metric: {ASSISTANT.index_metric_name}")
    print("Running startup tests...")
    run_bootstrap_tests()
    port = int(os.environ.get("PORT", "5000"))
    print(f"Serving on http://0.0.0.0:{port}")
    APP.run(host="0.0.0.0", port=port, debug=False, threaded=True)
