import { Link, useLocation } from "wouter";
import { useState } from "react";
import { Search, Film } from "lucide-react";
import { ModeToggle } from "./mode-toggle";
import { Input } from "@/components/ui/input";

export function Navbar() {
  const [search, setSearch] = useState("");
  const [, setLocation] = useLocation();

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (search.trim()) {
      setLocation(`/similar/${encodeURIComponent(search.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-md">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="bg-primary/10 p-2 rounded-xl group-hover:bg-primary/20 transition-colors">
            <Film className="w-6 h-6 text-primary" />
          </div>
          <span className="font-bold text-xl tracking-tight hidden sm:block">
            Cine<span className="text-primary">Match</span>
          </span>
        </Link>
        
        <form onSubmit={handleSearch} className="flex-1 max-w-md relative group">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-primary transition-colors" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search for a movie..."
            className="w-full pl-9 bg-muted/50 border-transparent focus-visible:bg-background focus-visible:ring-primary rounded-full transition-all"
          />
        </form>

        <ModeToggle />
      </div>
    </header>
  );
}
