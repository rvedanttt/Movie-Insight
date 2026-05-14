import { MovieCard, MovieSkeleton } from "./movie-card";
import { Movie } from "@workspace/api-client-react/src/generated/api.schemas";
import { AlertCircle } from "lucide-react";

interface MovieGridProps {
  movies: Movie[];
  isLoading?: boolean;
  error?: Error | null;
  skeletonCount?: number;
  emptyMessage?: string;
}

export function MovieGrid({ movies, isLoading, error, skeletonCount = 10, emptyMessage = "No movies found." }: MovieGridProps) {
  if (error) {
    return (
      <div className="w-full py-12 flex flex-col items-center justify-center text-center px-4">
        <div className="bg-destructive/10 p-4 rounded-full mb-4">
          <AlertCircle className="w-8 h-8 text-destructive" />
        </div>
        <h3 className="text-lg font-semibold mb-1">Failed to load movies</h3>
        <p className="text-muted-foreground text-sm max-w-md">
          {error.message || "An unexpected error occurred. Please try again later."}
        </p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
        {Array.from({ length: skeletonCount }).map((_, i) => (
          <MovieSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (movies.length === 0) {
    return (
      <div className="w-full py-24 flex flex-col items-center justify-center text-center px-4">
        <div className="bg-muted p-4 rounded-full mb-4">
          <AlertCircle className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold mb-1">No results</h3>
        <p className="text-muted-foreground text-sm max-w-md">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6">
      {movies.map((movie) => (
        <MovieCard key={movie.id} movie={movie} />
      ))}
    </div>
  );
}
