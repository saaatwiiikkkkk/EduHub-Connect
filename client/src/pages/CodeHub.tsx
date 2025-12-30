import { CodeEditor } from "@/components/CodeEditor";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { GitBranch, Star, Clock, Plus } from "lucide-react";

export function CodeHub() {
  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold mb-1">CodeHub Workspace</h1>
          <p className="text-muted-foreground text-sm">Collaborate, build, and share your projects.</p>
        </div>
        <Button className="bg-primary hover:bg-primary/90">
          <Plus size={18} className="mr-2" />
          New Project
        </Button>
      </div>

      <div className="grid grid-cols-12 gap-6 h-full">
        {/* Repo List */}
        <div className="col-span-12 md:col-span-3 space-y-4">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider px-1">Your Repositories</h2>
          <div className="space-y-3">
            {[
              { name: "eduhub-frontend", lang: "React", updated: "2h ago", active: true },
              { name: "python-algos", lang: "Python", updated: "1d ago", active: false },
              { name: "data-vis-d3", lang: "JavaScript", updated: "3d ago", active: false },
            ].map((repo, i) => (
              <Card key={i} className={`glass-card border-0 p-4 cursor-pointer hover:bg-white/5 transition-all ${repo.active ? 'ring-1 ring-primary/50 bg-primary/5' : ''}`}>
                <div className="flex justify-between items-start mb-2">
                  <div className="font-medium flex items-center gap-2">
                    <GitBranch size={16} className="text-muted-foreground" />
                    {repo.name}
                  </div>
                  {repo.active && <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>}
                </div>
                <div className="flex items-center gap-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-yellow-500"></div> {repo.lang}</span>
                  <span className="flex items-center gap-1"><Clock size={12} /> {repo.updated}</span>
                </div>
              </Card>
            ))}
          </div>
          
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider px-1 mt-6">Public Boilerplates</h2>
           <div className="space-y-3">
            {[
              { name: "react-starter", stars: 120 },
              { name: "django-api", stars: 85 },
            ].map((repo, i) => (
              <Card key={i} className="glass-card border-0 p-4 cursor-pointer hover:bg-white/5 transition-all opacity-80 hover:opacity-100">
                <div className="flex justify-between items-start mb-2">
                  <div className="font-medium text-sm">{repo.name}</div>
                  <div className="flex items-center gap-1 text-xs text-yellow-500">
                    <Star size={12} fill="currentColor" /> {repo.stars}
                  </div>
                </div>
                <Button variant="outline" size="sm" className="w-full text-xs h-7 border-white/10 hover:bg-white/5">Fork</Button>
              </Card>
            ))}
          </div>
        </div>

        {/* Editor Area */}
        <div className="col-span-12 md:col-span-9">
          <CodeEditor />
        </div>
      </div>
    </div>
  );
}
