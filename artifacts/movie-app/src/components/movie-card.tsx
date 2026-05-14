import { Movie } from "@workspace/api-client-react/src/generated/api.schemas";
import { Star, Calendar, Info, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

interface MovieCardProps {
  movie: Movie;
}

export function MovieCard({ movie }: MovieCardProps) {
  const ratingColor = 
    (movie.rating || 0) > 7 ? "text-green-500" :
    (movie.rating || 0) >= 5 ? "text-yellow-500" : "text-red-500";

  return (
    <Link href={`/similar/${encodeURIComponent(movie.title)}`}>
      <div className="group relative rounded-2xl overflow-hidden aspect-[2/3] bg-muted flex flex-col justify-end isolate cursor-pointer transition-transform duration-500 hover:scale-[1.02] hover:-translate-y-1 hover:shadow-2xl hover:shadow-primary/20 hover:z-10">
        {movie.poster_path ? (
          <img
            src={movie.poster_path}
            alt={movie.title}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 group-hover:blur-[2px]"
          />
        ) : (
          <div className="absolute inset-0 w-full h-full flex items-center justify-center bg-secondary">
            <Film className="w-12 h-12 text-muted-foreground opacity-20" />
          </div>
        )}

        {/* Gradient overlays */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent transition-opacity duration-500 group-hover:opacity-100" />
        <div className="absolute inset-0 bg-black/60 opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

        {/* Similarity Badge */}
        {movie.similarity_score != null && (
          <div className="absolute top-3 right-3 z-20">
            <Badge variant="secondary" className="bg-background/80 backdrop-blur text-xs font-mono font-bold shadow-sm shadow-black/50 border-primary/20 text-primary">
              {(movie.similarity_score * 100).toFixed(0)}% Match
            </Badge>
          </div>
        )}

        {/* Content */}
        <div className="relative z-20 p-4 sm:p-5 flex flex-col gap-2 translate-y-4 group-hover:translate-y-0 transition-transform duration-500 ease-out">
          <h3 className="font-bold text-lg sm:text-xl text-white leading-tight line-clamp-2 drop-shadow-md">
            {movie.title}
          </h3>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/80 font-medium">
            <div className="flex items-center gap-1">
              <Star className={`w-3.5 h-3.5 fill-current ${ratingColor}`} />
              <span className="drop-shadow">{movie.rating ? movie.rating.toFixed(1) : "N/A"}</span>
            </div>
            {movie.release_year && (
              <>
                <span className="w-1 h-1 rounded-full bg-white/30" />
                <div className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span className="drop-shadow">{movie.release_year}</span>
                </div>
              </>
            )}
          </div>

          {movie.genres && movie.genres.length > 0 && (
            <div className="flex items-center gap-1 text-xs text-white/70">
              <Layers className="w-3 h-3" />
              <span className="truncate drop-shadow">{movie.genres.slice(0, 3).join(", ")}</span>
            </div>
          )}

          {/* Hover Overview */}
          <div className="grid grid-rows-[0fr] group-hover:grid-rows-[1fr] transition-[grid-template-rows] duration-500 ease-in-out">
            <div className="overflow-hidden">
              <p className="text-white/70 text-sm mt-3 line-clamp-4 leading-relaxed font-light">
                {movie.overview || "No overview available."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function MovieSkeleton() {
  return (
    <div className="rounded-2xl overflow-hidden aspect-[2/3] bg-muted/50 border border-border/50 animate-pulse flex flex-col justify-end p-4">
      <div className="h-6 bg-muted rounded w-3/4 mb-2"></div>
      <div className="h-4 bg-muted rounded w-1/2"></div>
    </div>
  );
}

import { Film } from "lucide-react";
