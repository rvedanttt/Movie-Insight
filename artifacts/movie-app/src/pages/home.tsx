import { useGetTrendingMovies, useGetAllGenres, useGetRandomMovies } from "@workspace/api-client-react";
import { MovieGrid } from "@/components/movie-grid";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
import { Film, Play, Sparkles, TrendingUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const MOODS = [
  { name: "Happy", color: "bg-[#FFEB3B] text-black hover:bg-[#FDD835]" },
  { name: "Sad", color: "bg-[#4FC3F7] text-black hover:bg-[#29B6F6]" },
  { name: "Romantic", color: "bg-[#E53935] text-white hover:bg-[#D32F2F]" },
  { name: "Thrilling", color: "bg-[#263238] text-white hover:bg-[#37474F] border-red-500/50 border" },
  { name: "Excited", color: "bg-[#FF9800] text-white hover:bg-[#F57C00]" },
  { name: "Chill", color: "bg-[#66BB6A] text-black hover:bg-[#4CAF50]" },
];

export function Home() {
  const { data: trendingData, isLoading: trendingLoading, error: trendingError } = useGetTrendingMovies();
  const { data: genresData, isLoading: genresLoading } = useGetAllGenres();
  const { data: randomData, isLoading: randomLoading } = useGetRandomMovies();
  const [, setLocation] = useLocation();

  const trendingMovie = trendingData?.movies?.[0];

  return (
    <div className="pb-24">
      {/* Hero Section */}
      <section className="relative w-full h-[70vh] min-h-[500px] flex items-center justify-center mb-12">
        <div className="absolute inset-0 bg-background/20 z-10" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent z-10" />
        
        {trendingMovie?.backdrop_path || trendingMovie?.poster_path ? (
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-50 dark:opacity-30 mix-blend-luminosity"
            style={{ backgroundImage: `url(${trendingMovie.backdrop_path || trendingMovie.poster_path})` }}
          />
        ) : (
          <div className="absolute inset-0 bg-primary/5 pattern-dots pattern-primary/10 pattern-size-4 pattern-opacity-100" />
        )}

        <div className="container relative z-20 px-4 flex flex-col items-center text-center">
          <Badge variant="outline" className="mb-6 py-1.5 px-4 bg-background/50 backdrop-blur-md border-primary/30 text-primary">
            <Sparkles className="w-3.5 h-3.5 mr-2" />
            Your Personal Film Club
          </Badge>
          <h1 className="text-4xl md:text-6xl lg:text-7xl font-black tracking-tight mb-6 max-w-4xl text-balance">
            Discover <span className="text-primary italic font-serif font-medium">cinematic</span> brilliance matched to your taste.
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground mb-10 max-w-2xl font-light">
            Search for a movie you love, pick your current mood, or explore curated genres. We'll find the perfect next watch.
          </p>

          {/* Mood Selector */}
          <div className="flex flex-wrap justify-center gap-3 max-w-3xl">
            {MOODS.map((mood) => (
              <Button
                key={mood.name}
                onClick={() => setLocation(`/mood/${mood.name.toLowerCase()}`)}
                className={`${mood.color} rounded-full px-6 py-6 font-bold shadow-lg transition-transform hover:-translate-y-1`}
              >
                {mood.name}
              </Button>
            ))}
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 space-y-20">
        {/* Genres */}
        <section>
          <div className="flex items-center gap-2 mb-6">
            <Film className="w-5 h-5 text-primary" />
            <h2 className="text-2xl font-bold">Browse Genres</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {genresLoading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="h-9 w-24 bg-muted animate-pulse rounded-full" />
              ))
            ) : (
              genresData?.genres?.map((genre) => (
                <Link key={genre} href={`/genre/${encodeURIComponent(genre)}`}>
                  <Badge variant="secondary" className="px-4 py-1.5 text-sm cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors">
                    {genre}
                  </Badge>
                </Link>
              ))
            )}
          </div>
        </section>

        {/* Trending */}
        <section>
          <div className="flex items-center gap-2 mb-6">
            <TrendingUp className="w-5 h-5 text-primary" />
            <h2 className="text-2xl font-bold">Trending Now</h2>
          </div>
          <MovieGrid 
            movies={trendingData?.movies || []} 
            isLoading={trendingLoading} 
            error={trendingError as Error} 
          />
        </section>

        {/* Random Picks */}
        <section>
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Play className="w-5 h-5 text-accent" />
              <h2 className="text-2xl font-bold">Surprise Me</h2>
            </div>
            <Button variant="outline" size="sm" onClick={() => window.location.reload()}>
              Refresh
            </Button>
          </div>
          <MovieGrid 
            movies={randomData?.movies || []} 
            isLoading={randomLoading} 
            skeletonCount={6}
          />
        </section>
      </div>
    </div>
  );
}
