import { Router, type IRouter } from "express";
import {
  GetSimilarMoviesParams,
  GetMoviesByMoodParams,
  GetMoviesByGenreParams,
  SearchMoviesQueryParams,
} from "@workspace/api-zod";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const ML_SERVICE_URL = `http://localhost:${process.env.ML_PORT || 5001}`;
const TMDB_API_KEY = process.env.TMDB_API_KEY || "";
const TMDB_IMAGE_BASE = "https://image.tmdb.org/t/p/w500";
const TMDB_BACKDROP_BASE = "https://image.tmdb.org/t/p/w1280";
const TMDB_BASE = "https://api.themoviedb.org/3";

interface MlMovie {
  tmdb_id: number | null;
  title: string;
  similarity_score: number | null;
  genres: string[];
  overview: string;
  vote_average: number;
  vote_count: number;
  release_date: string;
  poster_path: string;
  backdrop_path: string;
}

interface Movie {
  id: number;
  tmdb_id: number | null;
  title: string;
  overview: string | null;
  genres: string[];
  rating: number | null;
  vote_count: number | null;
  poster_path: string | null;
  backdrop_path: string | null;
  release_year: number | null;
  similarity_score: number | null;
}

async function callMlService(path: string): Promise<MlMovie[]> {
  try {
    const res = await fetch(`${ML_SERVICE_URL}${path}`);
    if (!res.ok) {
      throw new Error(`ML service error: ${res.status}`);
    }
    const data = (await res.json()) as { movies: MlMovie[] };
    return data.movies || [];
  } catch (err) {
    logger.error({ err, path }, "ML service call failed");
    return [];
  }
}

async function enrichWithTmdb(mlMovies: MlMovie[]): Promise<Movie[]> {
  const enriched: Movie[] = [];
  let internalId = 1;

  for (const movie of mlMovies) {
    try {
      let posterPath: string | null = null;
      let backdropPath: string | null = null;
      let rating: number | null = null;
      let voteCount: number | null = null;
      let overview: string | null = movie.overview || null;
      let tmdbId: number | null = movie.tmdb_id || null;
      let genres = movie.genres || [];

      // Build poster/backdrop from TMDB data already in ML response
      if (movie.poster_path && movie.poster_path !== "None" && movie.poster_path !== "nan") {
        posterPath = movie.poster_path.startsWith("http")
          ? movie.poster_path
          : `${TMDB_IMAGE_BASE}${movie.poster_path}`;
      }
      if (movie.backdrop_path && movie.backdrop_path !== "None" && movie.backdrop_path !== "nan") {
        backdropPath = movie.backdrop_path.startsWith("http")
          ? movie.backdrop_path
          : `${TMDB_BACKDROP_BASE}${movie.backdrop_path}`;
      }

      if (movie.vote_average) rating = movie.vote_average;
      if (movie.vote_count) voteCount = movie.vote_count;

      // If poster is missing but we have TMDB ID, fetch additional details
      if (!posterPath && TMDB_API_KEY && tmdbId) {
        const tmdbRes = await fetch(
          `${TMDB_BASE}/movie/${tmdbId}?api_key=${TMDB_API_KEY}`
        );
        if (tmdbRes.ok) {
          const tmdbData = (await tmdbRes.json()) as {
            poster_path?: string;
            backdrop_path?: string;
            vote_average?: number;
            vote_count?: number;
            overview?: string;
            genres?: { name: string }[];
          };
          if (tmdbData.poster_path)
            posterPath = `${TMDB_IMAGE_BASE}${tmdbData.poster_path}`;
          if (tmdbData.backdrop_path)
            backdropPath = `${TMDB_BACKDROP_BASE}${tmdbData.backdrop_path}`;
          if (tmdbData.vote_average) rating = tmdbData.vote_average;
          if (tmdbData.vote_count) voteCount = tmdbData.vote_count;
          if (tmdbData.overview) overview = tmdbData.overview;
          if (tmdbData.genres?.length) genres = tmdbData.genres.map((g) => g.name);
        }
      }

      // If still no poster, search TMDB by title
      if (!posterPath && TMDB_API_KEY && movie.title) {
        const searchRes = await fetch(
          `${TMDB_BASE}/search/movie?api_key=${TMDB_API_KEY}&query=${encodeURIComponent(movie.title)}&page=1`
        );
        if (searchRes.ok) {
          const searchData = (await searchRes.json()) as {
            results?: {
              id: number;
              poster_path?: string;
              backdrop_path?: string;
              vote_average?: number;
              vote_count?: number;
              overview?: string;
            }[];
          };
          const first = searchData.results?.[0];
          if (first) {
            if (!tmdbId) tmdbId = first.id;
            if (first.poster_path)
              posterPath = `${TMDB_IMAGE_BASE}${first.poster_path}`;
            if (first.backdrop_path)
              backdropPath = `${TMDB_BACKDROP_BASE}${first.backdrop_path}`;
            if (first.vote_average && !rating) rating = first.vote_average;
            if (first.vote_count && !voteCount) voteCount = first.vote_count;
            if (first.overview && !overview) overview = first.overview;
          }
        }
      }

      const releaseYear = movie.release_date
        ? parseInt(movie.release_date.split("-")[0], 10) || null
        : null;

      enriched.push({
        id: internalId++,
        tmdb_id: tmdbId,
        title: movie.title,
        overview,
        genres,
        rating: rating ? Math.round(rating * 10) / 10 : null,
        vote_count: voteCount,
        poster_path: posterPath,
        backdrop_path: backdropPath,
        release_year: releaseYear,
        similarity_score: movie.similarity_score,
      });
    } catch (err) {
      logger.error({ err, title: movie.title }, "Error enriching movie");
    }
  }

  return enriched;
}

async function getTrendingFromTmdb(n = 20): Promise<Movie[]> {
  if (!TMDB_API_KEY) return [];
  try {
    const res = await fetch(
      `${TMDB_BASE}/trending/movie/week?api_key=${TMDB_API_KEY}&page=1`
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      results?: {
        id: number;
        title: string;
        overview?: string;
        genre_ids?: number[];
        vote_average?: number;
        vote_count?: number;
        poster_path?: string;
        backdrop_path?: string;
        release_date?: string;
      }[];
    };

    const genreMap: Record<number, string> = {
      28: "Action", 12: "Adventure", 16: "Animation", 35: "Comedy",
      80: "Crime", 99: "Documentary", 18: "Drama", 10751: "Family",
      14: "Fantasy", 36: "History", 27: "Horror", 10402: "Music",
      9648: "Mystery", 10749: "Romance", 878: "Science Fiction",
      10770: "TV Movie", 53: "Thriller", 10752: "War", 37: "Western",
    };

    return (data.results || []).slice(0, n).map((m, i) => ({
      id: i + 1,
      tmdb_id: m.id,
      title: m.title,
      overview: m.overview || null,
      genres: (m.genre_ids || []).map((id) => genreMap[id]).filter(Boolean),
      rating: m.vote_average ? Math.round(m.vote_average * 10) / 10 : null,
      vote_count: m.vote_count || null,
      poster_path: m.poster_path ? `${TMDB_IMAGE_BASE}${m.poster_path}` : null,
      backdrop_path: m.backdrop_path ? `${TMDB_BACKDROP_BASE}${m.backdrop_path}` : null,
      release_year: m.release_date ? parseInt(m.release_date.split("-")[0], 10) || null : null,
      similarity_score: null,
    }));
  } catch (err) {
    logger.error({ err }, "Error fetching trending from TMDB");
    return [];
  }
}

// GET /movies/similar/:title
router.get("/movies/similar/:title", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.title) ? req.params.title[0] : req.params.title;
  const parsed = GetSimilarMoviesParams.safeParse({ title: raw });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const mlMovies = await callMlService(
    `/ml/similar?title=${encodeURIComponent(parsed.data.title)}&n=12`
  );

  if (mlMovies.length === 0) {
    res.status(404).json({ error: `Movie "${parsed.data.title}" not found` });
    return;
  }

  const movies = await enrichWithTmdb(mlMovies);
  res.json({ movies, total: movies.length });
});

// GET /movies/mood/:mood
router.get("/movies/mood/:mood", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.mood) ? req.params.mood[0] : req.params.mood;
  const parsed = GetMoviesByMoodParams.safeParse({ mood: raw });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const mlMovies = await callMlService(
    `/ml/mood?mood=${encodeURIComponent(parsed.data.mood)}&n=12`
  );
  const movies = await enrichWithTmdb(mlMovies);
  res.json({ movies, total: movies.length });
});

// GET /movies/genre/:genre
router.get("/movies/genre/:genre", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.genre) ? req.params.genre[0] : req.params.genre;
  const parsed = GetMoviesByGenreParams.safeParse({ genre: raw });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const mlMovies = await callMlService(
    `/ml/genre?genre=${encodeURIComponent(parsed.data.genre)}&n=12`
  );
  const movies = await enrichWithTmdb(mlMovies);
  res.json({ movies, total: movies.length });
});

// GET /movies/random
router.get("/movies/random", async (_req, res): Promise<void> => {
  const mlMovies = await callMlService("/ml/random?n=12");
  const movies = await enrichWithTmdb(mlMovies);
  res.json({ movies, total: movies.length });
});

// GET /movies/search?q=query
router.get("/movies/search", async (req, res): Promise<void> => {
  const parsed = SearchMoviesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const mlMovies = await callMlService(
    `/ml/search?q=${encodeURIComponent(parsed.data.q)}&n=20`
  );
  const movies = await enrichWithTmdb(mlMovies);
  res.json({ movies, total: movies.length });
});

// GET /movies/trending
router.get("/movies/trending", async (_req, res): Promise<void> => {
  const movies = await getTrendingFromTmdb(20);
  res.json({ movies, total: movies.length });
});

// GET /movies/genres
router.get("/movies/genres", async (_req, res): Promise<void> => {
  try {
    const mlRes = await fetch(`${ML_SERVICE_URL}/ml/genres`);
    if (mlRes.ok) {
      const data = (await mlRes.json()) as { genres: string[] };
      res.json({ genres: data.genres || [] });
      return;
    }
  } catch {
    // fallback below
  }

  // Fallback genre list
  const genres = [
    "Action", "Adventure", "Animation", "Comedy", "Crime",
    "Documentary", "Drama", "Family", "Fantasy", "History",
    "Horror", "Mystery", "Romance", "Science Fiction", "Thriller", "War", "Western",
  ];
  res.json({ genres });
});

export default router;
