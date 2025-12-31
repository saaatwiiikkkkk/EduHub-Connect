import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Resource, InsertResource } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { BookOpen, Video, FileText, Link as LinkIcon, Plus, Trash2, ExternalLink } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useAuth } from "@/hooks/use-auth";

export function Resources() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);

  const { data: resources, isLoading } = useQuery<(Resource & { author: string })[]>({
    queryKey: ["/api/resources"],
  });

  const createResourceMutation = useMutation({
    mutationFn: async (resource: InsertResource) => {
      const res = await apiRequest("POST", "/api/resources", resource);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/resources"] });
      setIsAddOpen(false);
      toast({ title: "Resource added successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Failed to add resource", description: error.message, variant: "destructive" });
    },
  });

  const deleteResourceMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/resources/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/resources"] });
      toast({ title: "Resource deleted" });
    },
  });

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const resource = {
      title: formData.get("title") as string,
      description: formData.get("description") as string,
      link: formData.get("link") as string,
      type: formData.get("type") as string,
      subject: formData.get("subject") as string,
    };
    createResourceMutation.mutate(resource);
  };

  const getIcon = (type: string) => {
    switch (type) {
      case "video": return <Video className="h-5 w-5 text-blue-500" />;
      case "article": return <FileText className="h-5 w-5 text-green-500" />;
      case "book": return <BookOpen className="h-5 w-5 text-orange-500" />;
      default: return <LinkIcon className="h-5 w-5 text-gray-500" />;
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-5xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold font-display mb-2">Learning Resources</h1>
          <p className="text-muted-foreground">Share and discover educational materials</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus size={16} />
              Share Resource
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Share a Resource</DialogTitle>
              <DialogDescription>Add a new educational resource to the library.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              <div className="space-y-2">
                <Label htmlFor="title">Title</Label>
                <Input id="title" name="title" required placeholder="e.g., Introduction to React" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" name="description" required placeholder="Brief description of the resource..." />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="type">Type</Label>
                  <Select name="type" required defaultValue="article">
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="article">Article</SelectItem>
                      <SelectItem value="video">Video</SelectItem>
                      <SelectItem value="book">Book</SelectItem>
                      <SelectItem value="course">Course</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="subject">Subject</Label>
                  <Input id="subject" name="subject" required placeholder="e.g., Computer Science" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="link">Link</Label>
                <Input id="link" name="link" required type="url" placeholder="https://..." />
              </div>
              <Button type="submit" className="w-full" disabled={createResourceMutation.isPending}>
                {createResourceMutation.isPending ? "Sharing..." : "Share Resource"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <p>Loading resources...</p>
        ) : resources?.map((resource) => (
          <Card key={resource.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  {getIcon(resource.type)}
                  <span className="text-xs font-medium px-2 py-1 bg-secondary rounded-full capitalize">{resource.type}</span>
                </div>
                {user?.id === resource.userId && (
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => deleteResourceMutation.mutate(resource.id)}>
                    <Trash2 size={16} />
                  </Button>
                )}
              </div>
              <CardTitle className="text-lg mt-2 line-clamp-1">{resource.title}</CardTitle>
              <CardDescription className="line-clamp-2">{resource.description}</CardDescription>
            </CardHeader>
            <CardContent className="pb-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
                <span className="bg-primary/10 text-primary px-2 py-0.5 rounded text-xs">{resource.subject}</span>
                <span>•</span>
                <span>{formatDistanceToNow(new Date(resource.createdAt), { addSuffix: true })}</span>
              </div>
              <div className="text-xs text-muted-foreground">
                Shared by {resource.author}
              </div>
            </CardContent>
            <CardFooter>
              <Button variant="outline" className="w-full gap-2" asChild>
                <a href={resource.link} target="_blank" rel="noopener noreferrer">
                  <ExternalLink size={16} />
                  Visit Resource
                </a>
              </Button>
            </CardFooter>
          </Card>
        ))}
        {resources?.length === 0 && (
          <div className="col-span-full text-center py-12 text-muted-foreground">
            No resources shared yet. Be the first to share something!
          </div>
        )}
      </div>
    </div>
  );
}
