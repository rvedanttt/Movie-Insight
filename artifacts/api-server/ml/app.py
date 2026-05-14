"""
Flask ML Service for Movie Recommendations
Runs on internal port 5001.
Provides ML-based movie recommendation endpoints.
"""

import os
import sys
import logging
import threading
from flask import Flask, jsonify, request
from model import recommender

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(name)s %(levelname)s %(message)s",
    handlers=[logging.StreamHandler(sys.stdout)]
)
logger = logging.getLogger(__name__)

app = Flask(__name__)
app.config["JSON_SORT_KEYS"] = False


@app.route("/ml/health")
def health():
    return jsonify({"status": "ok", "ready": recommender.ready})


@app.route("/ml/similar")
def similar():
    title = request.args.get("title", "").strip()
    n = int(request.args.get("n", 12))
    if not title:
        return jsonify({"error": "title is required"}), 400
    movies = recommender.recommend_similar_movies(title, n)
    return jsonify({"movies": movies, "query": title})


@app.route("/ml/mood")
def by_mood():
    mood = request.args.get("mood", "").strip()
    n = int(request.args.get("n", 12))
    if not mood:
        return jsonify({"error": "mood is required"}), 400
    movies = recommender.recommend_movies_by_mood(mood, n)
    return jsonify({"movies": movies, "query": mood})


@app.route("/ml/genre")
def by_genre():
    genre = request.args.get("genre", "").strip()
    n = int(request.args.get("n", 12))
    if not genre:
        return jsonify({"error": "genre is required"}), 400
    movies = recommender.recommend_movies_by_genre(genre, n)
    return jsonify({"movies": movies, "query": genre})


@app.route("/ml/random")
def random_movies():
    n = int(request.args.get("n", 12))
    movies = recommender.random_recommendation(n)
    return jsonify({"movies": movies})


@app.route("/ml/search")
def search():
    q = request.args.get("q", "").strip()
    n = int(request.args.get("n", 20))
    if not q:
        return jsonify({"error": "q is required"}), 400
    movies = recommender.search_movies(q, n)
    return jsonify({"movies": movies, "query": q})


@app.route("/ml/genres")
def genres():
    genre_list = recommender.get_all_genres()
    return jsonify({"genres": genre_list})


def init_recommender():
    """Initialize the recommender in background thread."""
    try:
        recommender.initialize()
    except Exception as e:
        logger.error(f"Failed to initialize recommender: {e}")


if __name__ == "__main__":
    port = int(os.environ.get("ML_PORT", 5001))
    logger.info(f"Starting ML service on port {port}")

    # Initialize recommender in background so Flask starts immediately
    init_thread = threading.Thread(target=init_recommender, daemon=True)
    init_thread.start()

    app.run(host="0.0.0.0", port=port, debug=False)
