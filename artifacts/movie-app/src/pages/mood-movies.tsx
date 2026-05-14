import { useGetMoviesByMood, getGetMoviesByMoodQueryKey } from "@workspace/api-client-react";
import { MovieGrid } from "@/components/movie-grid";
import { Link } from "wouter";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function MoodMovies({ params }: { params: { mood: string } }) {
  const mood = params.mood.toLowerCase();
  
  // Need to cast to the specific union type required by the hook
  const typedMood = mood as "happy" | "sad" | "romantic" | "thrilling" | "excited" | "chill";
  
  const { data, isLoading, error } = useGetMoviesByMood(typedMood, {
    query: {
      enabled: !!typedMood,
      queryKey: getGetMoviesByMoodQueryKey(typedMood)
    }
  });

  const getMoodColor = (m: string) => {
    switch(m) {
      case 'happy': return 'text-[#FFEB3B] bg-[#FFEB3B]/10';
      case 'sad': return 'text-[#4FC3F7] bg-[#4FC3F7]/10';
      case 'romantic': return 'text-[#E53935] bg-[#E53935]/10';
      case 'thrilling': return 'text-red-500 bg-red-500/10';
      case 'excited': return 'text-[#FF9800] bg-[#FF9800]/10';
      case 'chill': return 'text-[#66BB6A] bg-[#66BB6A]/10';
      default: return 'text-primary bg-primary/10';
    }
  };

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
          <div className={`p-3 rounded-2xl ${getMoodColor(mood)}`}>
            <Sparkles className="w-8 h-8" />
          </div>
          <div>
            <p className="text-muted-foreground font-medium text-sm mb-1 uppercase tracking-wider">Mood Match</p>
            <h1 className="text-3xl md:text-5xl font-black capitalize">{mood}</h1>
          </div>
        </div>
      </div>

      <MovieGrid 
        movies={data?.movies || []} 
        isLoading={isLoading} 
        error={error as Error}
        emptyMessage={`No movies found for the mood "${mood}".`}
      />
    </div>
  );
}
