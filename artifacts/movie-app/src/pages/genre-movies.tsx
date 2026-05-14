import { useGetMoviesByGenre, getGetMoviesByGenreQueryKey } from "@workspace/api-client-react";
import { MovieGrid } from "@/components/movie-grid";
import { Link } from "wouter";
import { ArrowLeft, Film } from "lucide-react";
import { Button } from "@/components/ui/button";

export function GenreMovies({ params }: { params: { genre: string } }) {
  const decodedGenre = decodeURIComponent(params.genre);
  const { data, isLoading, error } = useGetMoviesByGenre(decodedGenre, {
    query: {
      enabled: !!decodedGenre,
      queryKey: getGetMoviesByGenreQueryKey(decodedGenre)
    }
  });

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 space-y-4">
        <Link href="/">
          <Button variant="ghost" size="sm" className="pl-0 text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>
        </Link>
        <div className="flex items-end gap-4">
          <div className="bg-primary/10 p-3 rounded-2xl">
            <Film className="w-8 h-8 text-primary" />
          </div>
          <div>
            <p className="text-muted-foreground font-medium text-sm mb-1 uppercase tracking-wider">Genre</p>
            <h1 className="text-3xl md:text-5xl font-black capitalize">{decodedGenre}</h1>
          </div>
        </div>
      </div>

      <MovieGrid 
        movies={data?.movies || []} 
        isLoading={isLoading} 
        error={error as Error}
        emptyMessage={`No movies found for the genre "${decodedGenre}".`}
      />
    </div>
  );
}
