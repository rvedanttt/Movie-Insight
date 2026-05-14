"""
ML Movie Recommender
Uses TF-IDF vectorizer and cosine similarity to recommend movies.
Fetches initial dataset from TMDB API.
"""

import os
import pickle
import logging
import requests
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import numpy as np

logger = logging.getLogger(__name__)

DATA_DIR = os.path.join(os.path.dirname(__file__), "data")
DATA_FILE = os.path.join(DATA_DIR, "movies.csv")
VECTORIZER_FILE = os.path.join(DATA_DIR, "vectorizer.pkl")
SIMILARITY_FILE = os.path.join(DATA_DIR, "similarity.pkl")

TMDB_API_KEY = os.environ.get("TMDB_API_KEY", "")
TMDB_BASE = "https://api.themoviedb.org/3"

MOOD_KEYWORDS = {
    "happy": ["comedy", "animation", "family", "fun", "adventure", "joy", "musical"],
    "sad": ["drama", "tragedy", "loss", "grief", "melancholy", "tearjerker", "emotional"],
    "romantic": ["romance", "love", "relationship", "wedding", "passion", "heart"],
    "thrilling": ["thriller", "suspense", "crime", "mystery", "chase", "tension", "danger"],
    "excited": ["action", "adventure", "explosion", "hero", "battle", "epic", "war"],
    "chill": ["comedy", "animation", "slice of life", "relaxing", "documentary", "fantasy"],
}

MOOD_GENRES = {
    "happy": ["Comedy", "Animation", "Family", "Adventure"],
    "sad": ["Drama", "Romance"],
    "romantic": ["Romance", "Drama"],
    "thrilling": ["Thriller", "Crime", "Mystery", "Horror"],
    "excited": ["Action", "Adventure", "Science Fiction"],
    "chill": ["Comedy", "Animation", "Fantasy", "Documentary"],
}


class MovieRecommender:
    def __init__(self):
        self.df = None
        self.vectorizer = None
        self.similarity_matrix = None
        self.title_to_idx = {}
        self.ready = False

    def initialize(self):
        """Initialize: load/fetch data, build ML model."""
        os.makedirs(DATA_DIR, exist_ok=True)

        if not os.path.exists(DATA_FILE) or os.path.getsize(DATA_FILE) < 100:
            logger.info("Fetching movie data from TMDB...")
            self._fetch_and_save_data()
        else:
            logger.info("Loading existing movie data...")

        self._load_data()
        self._build_model()
        self.ready = True
        logger.info(f"Recommender ready with {len(self.df)} movies")

    def _fetch_and_save_data(self):
        """Fetch popular movies from TMDB and save to CSV."""
        if not TMDB_API_KEY:
            logger.warning("No TMDB_API_KEY set, creating sample dataset")
            self._create_sample_data()
            return

        movies = []
        for page in range(1, 11):  # 10 pages = up to 200 movies
            try:
                # Discover popular movies
                url = f"{TMDB_BASE}/discover/movie"
                params = {
                    "api_key": TMDB_API_KEY,
                    "sort_by": "popularity.desc",
                    "page": page,
                    "vote_count.gte": 100,
                    "language": "en-US",
                    "include_adult": "false",
                }
                resp = requests.get(url, params=params, timeout=10)
                resp.raise_for_status()
                data = resp.json()

                for movie in data.get("results", []):
                    genre_names = self._get_genre_names(movie.get("genre_ids", []))
                    movies.append({
                        "id": movie["id"],
                        "title": movie.get("title", ""),
                        "genres": " ".join(genre_names),
                        "overview": movie.get("overview", ""),
                        "keywords": " ".join(genre_names),  # use genres as keywords fallback
                        "cast": "",
                        "crew": "",
                        "vote_average": movie.get("vote_average", 0),
                        "vote_count": movie.get("vote_count", 0),
                        "release_date": movie.get("release_date", ""),
                        "poster_path": movie.get("poster_path", ""),
                        "backdrop_path": movie.get("backdrop_path", ""),
                    })
            except Exception as e:
                logger.error(f"Error fetching page {page}: {e}")

        if movies:
            df = pd.DataFrame(movies).drop_duplicates(subset=["id"])
            df.to_csv(DATA_FILE, index=False)
            logger.info(f"Saved {len(df)} movies to {DATA_FILE}")
        else:
            self._create_sample_data()

    def _get_genre_names(self, genre_ids):
        """Convert TMDB genre IDs to names."""
        genre_map = {
            28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy",
            80: "Crime", 99: "Documentary", 18: "Drama", 10751: "Family",
            14: "Fantasy", 36: "History", 27: "Horror", 10402: "Music",
            9648: "Mystery", 10749: "Romance", 878: "Science Fiction",
            10770: "TV Movie", 53: "Thriller", 10752: "War", 37: "Western"
        }
        return [genre_map.get(gid, "") for gid in genre_ids if gid in genre_map]

    def _create_sample_data(self):
        """Create a minimal sample dataset when TMDB is unavailable."""
        sample_movies = [
            {"id": 1, "title": "The Dark Knight", "genres": "Action Crime Drama Thriller", "overview": "Batman faces the Joker", "keywords": "superhero batman joker gotham", "cast": "Christian Bale Heath Ledger", "crew": "Christopher Nolan", "vote_average": 9.0, "vote_count": 30000, "release_date": "2008-07-18", "poster_path": "", "backdrop_path": ""},
            {"id": 2, "title": "Inception", "genres": "Action Adventure Science Fiction Thriller", "overview": "A thief enters dreams", "keywords": "dream heist subconscious layers", "cast": "Leonardo DiCaprio Joseph Gordon-Levitt", "crew": "Christopher Nolan", "vote_average": 8.8, "vote_count": 32000, "release_date": "2010-07-16", "poster_path": "", "backdrop_path": ""},
            {"id": 3, "title": "The Shawshank Redemption", "genres": "Drama Crime", "overview": "A man wrongly imprisoned escapes", "keywords": "prison friendship hope redemption", "cast": "Tim Robbins Morgan Freeman", "crew": "Frank Darabont", "vote_average": 9.3, "vote_count": 25000, "release_date": "1994-09-23", "poster_path": "", "backdrop_path": ""},
        ]
        df = pd.DataFrame(sample_movies)
        df.to_csv(DATA_FILE, index=False)

    def _load_data(self):
        """Load movie data from CSV."""
        self.df = pd.read_csv(DATA_FILE)
        # Fill NaN values
        for col in ["title", "genres", "overview", "keywords", "cast", "crew"]:
            if col in self.df.columns:
                self.df[col] = self.df[col].fillna("")
            else:
                self.df[col] = ""

        # Create combined features column for TF-IDF
        self.df["features"] = (
            self.df["title"] + " " +
            self.df["genres"] + " " +
            self.df["overview"] + " " +
            self.df["keywords"] + " " +
            self.df["cast"] + " " +
            self.df["crew"]
        )
        self.df["features"] = self.df["features"].str.lower()

        # Build title-to-index lookup (case-insensitive)
        self.title_to_idx = {
            title.lower(): idx
            for idx, title in enumerate(self.df["title"])
        }

    def _build_model(self):
        """Build or load TF-IDF model and similarity matrix."""
        if os.path.exists(VECTORIZER_FILE) and os.path.exists(SIMILARITY_FILE):
            try:
                with open(VECTORIZER_FILE, "rb") as f:
                    self.vectorizer = pickle.load(f)
                with open(SIMILARITY_FILE, "rb") as f:
                    self.similarity_matrix = pickle.load(f)
                logger.info("Loaded cached model from disk")
                return
            except Exception as e:
                logger.warning(f"Failed to load cached model: {e}")

        logger.info("Training TF-IDF model...")
        self.vectorizer = TfidfVectorizer(
            max_features=5000,
            stop_words="english",
            ngram_range=(1, 2),
        )
        tfidf_matrix = self.vectorizer.fit_transform(self.df["features"])
        self.similarity_matrix = cosine_similarity(tfidf_matrix)

        # Save to disk
        with open(VECTORIZER_FILE, "wb") as f:
            pickle.dump(self.vectorizer, f)
        with open(SIMILARITY_FILE, "wb") as f:
            pickle.dump(self.similarity_matrix, f)
        logger.info("Model trained and saved")

    def recommend_similar_movies(self, movie_title: str, n: int = 12):
        """Get movies similar to the given title using cosine similarity."""
        title_lower = movie_title.lower().strip()

        # Find matching index (exact or partial)
        idx = self.title_to_idx.get(title_lower)
        if idx is None:
            # Try partial match
            for key, val in self.title_to_idx.items():
                if title_lower in key or key in title_lower:
                    idx = val
                    break

        if idx is None:
            return []

        sim_scores = list(enumerate(self.similarity_matrix[idx]))
        sim_scores = sorted(sim_scores, key=lambda x: x[1], reverse=True)
        sim_scores = [s for s in sim_scores if s[0] != idx][:n]

        results = []
        for i, score in sim_scores:
            row = self.df.iloc[i]
            results.append({
                "tmdb_id": int(row.get("id", 0)),
                "title": str(row["title"]),
                "similarity_score": float(score),
                "genres": [g.strip() for g in str(row["genres"]).split() if g.strip()],
                "overview": str(row["overview"]),
                "vote_average": float(row.get("vote_average", 0)) if str(row.get("vote_average", "")) != "nan" else 0,
                "vote_count": int(row.get("vote_count", 0)) if str(row.get("vote_count", "")) != "nan" else 0,
                "release_date": str(row.get("release_date", "")),
                "poster_path": str(row.get("poster_path", "")),
                "backdrop_path": str(row.get("backdrop_path", "")),
            })
        return results

    def recommend_movies_by_mood(self, mood: str, n: int = 12):
        """Get movies matching a mood using genre/keyword filtering."""
        mood_lower = mood.lower()
        target_genres = MOOD_GENRES.get(mood_lower, [])
        keywords = MOOD_KEYWORDS.get(mood_lower, [])

        if not target_genres and not keywords:
            return self.random_recommendation(n)

        # Score each movie by how well it matches the mood
        scored = []
        for idx, row in self.df.iterrows():
            genres_text = str(row["genres"]).lower()
            features_text = str(row["features"]).lower()
            score = 0

            for genre in target_genres:
                if genre.lower() in genres_text:
                    score += 2

            for kw in keywords:
                if kw in features_text:
                    score += 1

            if score > 0:
                scored.append((idx, score))

        if not scored:
            return self.random_recommendation(n)

        scored.sort(key=lambda x: x[1], reverse=True)
        # Add some randomness to variety
        top_pool = scored[:min(len(scored), n * 3)]
        np.random.shuffle(top_pool)
        selected = top_pool[:n]

        results = []
        for idx, score in selected:
            row = self.df.iloc[idx]
            results.append(self._row_to_dict(row))
        return results

    def recommend_movies_by_genre(self, genre: str, n: int = 12):
        """Get movies by a specific genre."""
        genre_lower = genre.lower()
        mask = self.df["genres"].str.lower().str.contains(genre_lower, na=False)
        genre_movies = self.df[mask].copy()

        if len(genre_movies) == 0:
            return []

        # Sort by vote_average descending, then shuffle for variety
        if "vote_average" in genre_movies.columns:
            genre_movies = genre_movies.sort_values("vote_average", ascending=False)

        sample_size = min(n, len(genre_movies))
        # Take top rated but add some randomness
        top_pool = genre_movies.head(min(len(genre_movies), n * 3))
        sampled = top_pool.sample(frac=1).head(sample_size)

        return [self._row_to_dict(row) for _, row in sampled.iterrows()]

    def random_recommendation(self, n: int = 12):
        """Get random movie recommendations."""
        sample_size = min(n, len(self.df))
        sampled = self.df.sample(sample_size)
        return [self._row_to_dict(row) for _, row in sampled.iterrows()]

    def search_movies(self, query: str, n: int = 20):
        """Search movies by title."""
        query_lower = query.lower()
        mask = self.df["title"].str.lower().str.contains(query_lower, na=False, regex=False)
        matches = self.df[mask].head(n)
        return [self._row_to_dict(row) for _, row in matches.iterrows()]

    def get_all_genres(self):
        """Get all unique genres from the dataset."""
        all_genres = set()
        for genres_str in self.df["genres"].dropna():
            for genre in str(genres_str).split():
                g = genre.strip()
                if g and len(g) > 2:
                    all_genres.add(g)
        return sorted(list(all_genres))

    def _row_to_dict(self, row):
        """Convert a DataFrame row to a movie dict."""
        genres_raw = str(row.get("genres", ""))
        genres_list = [g.strip() for g in genres_raw.split() if g.strip()]
        return {
            "tmdb_id": int(row.get("id", 0)) if str(row.get("id", "")) not in ["nan", ""] else None,
            "title": str(row["title"]),
            "similarity_score": None,
            "genres": genres_list,
            "overview": str(row.get("overview", "")),
            "vote_average": float(row.get("vote_average", 0)) if str(row.get("vote_average", "")) not in ["nan", ""] else 0,
            "vote_count": int(row.get("vote_count", 0)) if str(row.get("vote_count", "")) not in ["nan", ""] else 0,
            "release_date": str(row.get("release_date", "")),
            "poster_path": str(row.get("poster_path", "")),
            "backdrop_path": str(row.get("backdrop_path", "")),
        }


# Singleton recommender instance
recommender = MovieRecommender()
