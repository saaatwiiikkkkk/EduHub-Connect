import { Feed } from "@/components/Feed";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Trophy, Calendar, Zap, Plus, Loader2, Trash2, Code, Star, UserPlus } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Story, User, Project, Event as AppEvent, InsertEvent } from "@shared/schema";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function Dashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [storyContent, setStoryContent] = useState("");
  const [storyImage, setStoryImage] = useState<File | null>(null);
  const [isStoryOpen, setIsStoryOpen] = useState(false);
  const [currentStoryIndex, setCurrentStoryIndex] = useState<number | null>(null);

  const { data: rawStories, isLoading: isLoadingStories } = useQuery<(Story & { author: string, avatar: string })[]>({
    queryKey: ["/api/stories"],
    queryFn: async () => {
      const res = await fetch("/api/stories");
      if (!res.ok) throw new Error("Failed to fetch stories");
      return res.json();
    },
  });

  const { data: suggestedUsers } = useQuery<User[]>({
    queryKey: ["/api/users/suggested"],
  });

  // Group stories by user
  const storiesByUser = useMemo(() => {
    if (!rawStories) return [];
    const groups = new Map<string, (Story & { author: string, avatar: string })[]>();
    
    rawStories.forEach(story => {
      const existing = groups.get(story.userId) || [];
      groups.set(story.userId, [...existing, story]);
    });
    
    return Array.from(groups.values());
  }, [rawStories]);

  // Flatten the grouped stories for the viewer navigation (User A stories -> User B stories)
  const viewerStories = useMemo(() => {
    return storiesByUser.flat();
  }, [storiesByUser]);

  const { data: featuredProjects, isLoading: isLoadingProjects } = useQuery<Project[]>({
    queryKey: ["/api/projects/public"],
    queryFn: async () => {
      const res = await fetch("/api/projects/public");
      if (!res.ok) throw new Error("Failed to fetch projects");
      return res.json();
    },
  });

  const [isEventDialogOpen, setIsEventDialogOpen] = useState(false);
  const [newEvent, setNewEvent] = useState<Partial<InsertEvent>>({
    title: "",
    description: "",
    location: "",
    date: new Date(),
  });

  const { data: events, isLoading: isLoadingEvents } = useQuery<AppEvent[]>({
    queryKey: ["/api/events"],
  });

  const createEventMutation = useMutation({
    mutationFn: async (event: InsertEvent) => {
      const res = await apiRequest("POST", "/api/events", event);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      setIsEventDialogOpen(false);
      setNewEvent({
        title: "",
        description: "",
        location: "",
        date: new Date(),
      });
      toast({
        title: "Event created",
        description: "Your event has been scheduled.",
      });
    },
  });

  const deleteEventMutation = useMutation({
    mutationFn: async (eventId: string) => {
      await apiRequest("DELETE", `/api/events/${eventId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/events"] });
      toast({
        title: "Event deleted",
        description: "The event has been removed.",
      });
    },
  });

  const createStoryMutation = useMutation({
    mutationFn: async (data: { content: string, image: File | null }) => {
      const formData = new FormData();
      formData.append("content", data.content);
      if (data.image) {
        formData.append("image", data.image);
      }
      
      const res = await fetch("/api/stories", {
        method: "POST",
        body: formData,
      });
      
      if (!res.ok) {
        throw new Error("Failed to create story");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stories"] });
      setIsStoryOpen(false);
      setStoryContent("");
      setStoryImage(null);
      toast({
        title: "Story added",
        description: "Your story has been shared successfully.",
      });
    },
  });
const deleteStoryMutation = useMutation({
    mutationFn: async (storyId: string) => {
      await apiRequest("DELETE", `/api/stories/${storyId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stories"] });
      setCurrentStoryIndex(null);
      toast({
        title: "Moment deleted",
        description: "Your moment has been removed.",
      });
    },
  });

  const handleNextStory = () => {
    if (viewerStories && currentStoryIndex !== null && currentStoryIndex < viewerStories.length - 1) {
      setCurrentStoryIndex(currentStoryIndex + 1);
    } else {
      setCurrentStoryIndex(null);
    }
  };

  const handlePrevStory = () => {
    if (viewerStories && currentStoryIndex !== null && currentStoryIndex > 0) {
      setCurrentStoryIndex(currentStoryIndex - 1);
    }
  };

  const currentStory = viewerStories && currentStoryIndex !== null ? viewerStories[currentStoryIndex] : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-7xl mx-auto">
      <Dialog open={currentStoryIndex !== null} onOpenChange={(open) => !open && setCurrentStoryIndex(null)}>
        <DialogContent className="sm:max-w-md p-0 overflow-hidden bg-black/90 border-zinc-800 text-white">
          {currentStory && (
            <div className="relative flex flex-col h-[80vh] md:h-[600px]">
              {/* Progress Bars */}
              <div className="absolute top-0 left-0 right-0 z-50 flex gap-1 p-2">
                {viewerStories?.map((_, idx) => (
                  <div key={idx} className="h-1 flex-1 bg-white/20 rounded-full overflow-hidden">
                    <div 
                      className={`h-full bg-white transition-all duration-300 ${
                        idx < (currentStoryIndex ?? 0) ? "w-full" : 
                        idx === currentStoryIndex ? "w-full" : "w-0"
                      }`} 
                    />
                  </div>
                ))}
              </div>

              {/* Header */}
              <div className="absolute top-4 left-0 right-0 z-40 flex items-center justify-between px-4 mt-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-white/20">
                    {currentStory.avatar && currentStory.avatar !== "AC" ? (
                      <img src={currentStory.avatar} alt={currentStory.author} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-zinc-800 flex items-center justify-center text-xs font-bold">
                        {currentStory.author.substring(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <span className="font-semibold text-sm">{currentStory.author}</span>
                  <span className="text-xs text-white/60">• {new Date(currentStory.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>
                
                {user?.id === currentStory.userId && (
                  <Button 
                    variant="ghost" 
                    size="icon"
                    className="text-white/60 hover:text-white hover:bg-white/10"
                    onClick={() => deleteStoryMutation.mutate(currentStory.id)}
                    disabled={deleteStoryMutation.isPending}
                  >
                    {deleteStoryMutation.isPending ? <Loader2 className="animate-spin w-4 h-4" /> : <Trash2 className="w-4 h-4" />}
                  </Button>
                )}
              </div>

              {/* Content Area - Clickable for navigation */}
              <div className="flex-1 relative flex items-center justify-center bg-zinc-900" onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const x = e.clientX - rect.left;
                if (x > rect.width / 2) {
                  handleNextStory();
                } else {
                  handlePrevStory();
                }
              }}>
                {currentStory.mediaUrl ? (
                  <img src={currentStory.mediaUrl} alt="Story" className="max-h-full max-w-full object-contain" />
                ) : (
                  <div className="p-8 text-center text-xl font-medium">
                    {currentStory.content}
                  </div>
                )}
                
                {/* Text overlay if image exists */}
                {currentStory.mediaUrl && currentStory.content && (
                  <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent pt-12">
                    <p className="text-white text-center">{currentStory.content}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Main Feed Area */}
      <div className="lg:col-span-8 space-y-6">
        {/* Stories/Moments Section */}
        <Card className="p-4 bg-card/50 backdrop-blur-sm border-border/50">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2">
              <Zap className="w-5 h-5 text-yellow-500" />
              Moments
            </h2>
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
              View All
            </Button>
          </div>
          
          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
            {/* Add Story Button */}
            <Dialog open={isStoryOpen} onOpenChange={setIsStoryOpen}>
              <DialogTrigger asChild>
                <div className="flex flex-col items-center gap-2 min-w-[70px] cursor-pointer group">
                  <div className="w-16 h-16 rounded-full border-2 border-dashed border-muted-foreground/50 flex items-center justify-center group-hover:border-primary transition-colors bg-muted/20">
                    <Plus className="w-6 h-6 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                  <span className="text-xs text-muted-foreground font-medium group-hover:text-primary transition-colors">Add New</span>
                </div>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Share a Moment</DialogTitle>
                  <DialogDescription>
                    Share what's on your mind. Moments disappear after 24 hours.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Content</Label>
                    <Textarea 
                      placeholder="What's happening?" 
                      value={storyContent}
                      onChange={(e) => setStoryContent(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Image (Optional)</Label>
                    <Input 
                      type="file" 
                      accept="image/*"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setStoryImage(e.target.files[0]);
                        }
                      }}
                    />
                  </div>
                  <Button 
                    className="w-full" 
                    onClick={() => createStoryMutation.mutate({ content: storyContent, image: storyImage })}
                    disabled={createStoryMutation.isPending || (!storyContent && !storyImage)}
                  >
                    {createStoryMutation.isPending ? <Loader2 className="animate-spin mr-2" /> : null}
                    Share Moment
                  </Button>
                </div>
              </DialogContent>
            </Dialog>

            {isLoadingStories ? (
              <div className="flex flex-col items-center gap-2 min-w-[70px]">
                <Skeleton className="w-16 h-16 rounded-full" />
                <Skeleton className="w-12 h-3" />
              </div>
            ) : storiesByUser.map((userStories) => (
              <div 
                key={userStories[0].userId} 
                className="flex flex-col items-center gap-2 min-w-[70px] cursor-pointer group"
                onClick={() => {
                  const firstStoryId = userStories[0].id;
                  const index = viewerStories.findIndex(s => s.id === firstStoryId);
                  setCurrentStoryIndex(index);
                }}
              >
                <div className="w-16 h-16 rounded-full p-[2px] bg-gradient-to-tr from-primary to-purple-500">
                  <div className="w-full h-full rounded-full border-2 border-background overflow-hidden bg-black/50 flex items-center justify-center relative">
                    {userStories[0].avatar && userStories[0].avatar !== "AC" ? (
                      <img src={userStories[0].avatar} alt={userStories[0].author} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xs font-bold text-white">{userStories[0].author.substring(0, 2).toUpperCase()}</span>
                    )}
                  </div>
                </div>
                <span className="text-xs text-muted-foreground font-medium truncate w-16 text-center">{userStories[0].author}</span>
              </div>
            ))}
          </div>
        </Card>

        <Feed />
      </div>

      {/* Right Sidebar Widgets */}
      <div className="lg:col-span-4 space-y-6 hidden lg:block">
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
          <Card className="glass-card border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-lg flex items-center gap-2">
                  <Code className="text-blue-500" size={20} />
                  Featured Projects
                </h3>
                <span className="text-xs text-muted-foreground">Community Picks</span>
              </div>
              <div className="space-y-4">
                {isLoadingProjects ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="animate-spin text-muted-foreground" />
                  </div>
                ) : featuredProjects?.slice(0, 5).map((project) => (
                  <div key={project.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer group">
                    <div className="flex flex-col gap-1 overflow-hidden">
                      <span className="text-sm font-medium truncate group-hover:text-primary transition-colors">{project.name}</span>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="w-2 h-2 rounded-full bg-yellow-400" />
                        {project.language || "JavaScript"}
                      </div>
                    </div>
                    <Badge variant="secondary" className="bg-primary/10 text-primary flex items-center gap-1">
                      <Star className="w-3 h-3 fill-primary" />
                      {project.stars || 0}
                    </Badge>
                  </div>
                ))}
                {featuredProjects?.length === 0 && (
                  <div className="text-center text-xs text-muted-foreground py-2">
                    No public projects yet. Share yours!
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>


        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
          <Card className="glass-card border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-lg flex items-center gap-2">
                  <UserPlus className="text-primary" size={20} />
                  Suggested Connections
                </h3>
              </div>
              <div className="space-y-4">
                {suggestedUsers?.slice(0, 3).map((suggestedUser) => (
                  <div key={suggestedUser.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={suggestedUser.avatar || undefined} />
                        <AvatarFallback>{suggestedUser.username.charAt(0).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium leading-none">{suggestedUser.name || suggestedUser.username}</p>
                        <p className="text-xs text-muted-foreground">{suggestedUser.role}</p>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 text-primary hover:text-primary/80 hover:bg-primary/10" 
                      onClick={() => toast({ title: "Request Sent", description: `Connection request sent to ${suggestedUser.username}` })}
                    >
                      <UserPlus size={16} />
                    </Button>
                  </div>
                ))}
                {(!suggestedUsers || suggestedUsers.length === 0) && (
                   <p className="text-sm text-muted-foreground">No suggestions available.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
        
        <div className="p-4 rounded-xl bg-gradient-to-br from-primary/20 to-purple-500/10 border border-primary/20">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Calendar className="text-primary" size={18} />
              <h4 className="font-bold text-sm">Upcoming Events</h4>
            </div>
            <Dialog open={isEventDialogOpen} onOpenChange={setIsEventDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-6 w-6 hover:bg-primary/20">
                  <Plus className="h-4 w-4" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add New Event</DialogTitle>
                  <DialogDescription>Schedule an upcoming event for the community.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Event Title</Label>
                    <Input 
                      value={newEvent.title}
                      onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                      placeholder="e.g. Hackathon 2025"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Textarea 
                      value={newEvent.description}
                      onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                      placeholder="Event details..."
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Date & Time</Label>
                    <Input 
                      type="datetime-local"
                      onChange={(e) => setNewEvent({ ...newEvent, date: new Date(e.target.value) })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Location</Label>
                    <Input 
                      value={newEvent.location}
                      onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })}
                      placeholder="e.g. Online, Room 302"
                    />
                  </div>
                  <Button 
                    className="w-full" 
                    onClick={() => {
                      if (newEvent.title && newEvent.description && newEvent.date && newEvent.location) {
                        createEventMutation.mutate(newEvent as InsertEvent);
                      }
                    }}
                    disabled={createEventMutation.isPending || !newEvent.title || !newEvent.description || !newEvent.date || !newEvent.location}
                  >
                    {createEventMutation.isPending ? <Loader2 className="animate-spin mr-2" /> : null}
                    Create Event
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
          
          <div className="space-y-3">
            {isLoadingEvents ? (
              <div className="flex justify-center py-4">
                <Loader2 className="animate-spin text-muted-foreground" />
              </div>
            ) : events?.map((event) => (
              <div key={event.id} className="flex gap-3 items-center group relative">
                <div className="bg-background/60 p-2 rounded-lg text-center min-w-[3.5rem] shadow-sm">
                  <div className="text-[10px] font-bold text-primary uppercase">
                    {format(new Date(event.date), "MMM")}
                  </div>
                  <div className="text-lg font-bold leading-none">
                    {format(new Date(event.date), "dd")}
                  </div>
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium leading-tight">{event.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {format(new Date(event.date), "h:mm a")} • {event.location}
                  </p>
                </div>
                {user?.id === event.organizerId && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity absolute right-0 top-1/2 -translate-y-1/2"
                    onClick={() => deleteEventMutation.mutate(event.id)}
                  >
                    <Trash2 className="h-3 w-3 text-destructive" />
                  </Button>
                )}
              </div>
            ))}
            
            {events?.length === 0 && (
              <div className="text-center text-xs text-muted-foreground py-2">
                No upcoming events.
              </div>
            )}
          </div>
          <Button variant="ghost" className="w-full mt-4 text-xs h-8 hover:bg-primary/10 hover:text-primary">View Calendar</Button>
        </div>
      </div>
    </div>
  );
}
