import { CodeEditor } from "@/components/CodeEditor";
import { Whiteboard } from "@/components/Whiteboard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GitBranch, Star, Clock, Plus, Loader2, Copy, Users, Trash2, Search, UserPlus, UserMinus, Download } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Project, InsertProject, User } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from "@/components/ui/resizable";
import JSZip from "jszip";
import { saveAs } from "file-saver";

import { useLocation } from "wouter";
import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { MessageSquare, Send, Bot, Sparkles } from "lucide-react";

function LastUpdatedInfo({ userId, updatedAt }: { userId?: string | null, updatedAt: Date | string }) {
  const { data: user } = useQuery<User>({
    queryKey: [`/api/users/${userId}`],
    enabled: !!userId,
  });

  if (!userId || !user) {
    return (
      <div className="flex items-center gap-1 text-xs text-muted-foreground ml-2">
        <Clock className="h-3 w-3" />
        <span>Updated {formatDistanceToNow(new Date(updatedAt), { addSuffix: true })}</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1 text-xs text-muted-foreground ml-2">
      <Clock className="h-3 w-3" />
      <span>Updated {formatDistanceToNow(new Date(updatedAt), { addSuffix: true })} by {user.username}</span>
    </div>
  );
}

interface ProjectMessage {
  id: string;
  text: string;
  sender: { id: string, username: string };
  timestamp: string;
}

export function CodeHub() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [location] = useLocation();
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCollaboratorsOpen, setIsCollaboratorsOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [newProject, setNewProject] = useState<InsertProject>({ name: "", description: "", language: "javascript", code: "// Start coding...", isPublic: true });
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"code" | "whiteboard">("code");
  
  // Socket & Chat state
  const socketRef = useRef<Socket | null>(null);
  const [activeUsers, setActiveUsers] = useState<{id: string, username: string}[]>([]);
  const [messages, setMessages] = useState<ProjectMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isChatOpen, setIsChatOpen] = useState(false);

  // AI Chat State
  const [chatMode, setChatMode] = useState<'project' | 'ai'>('project');
  const [aiMessages, setAiMessages] = useState<{role: 'user' | 'assistant', content: string}[]>([]);
  const [aiInput, setAiInput] = useState("");

  const aiChatMutation = useMutation({
    mutationFn: async (message: string) => {
      const res = await apiRequest("POST", "/api/ai/chat", { message });
      return await res.json();
    },
    onSuccess: (data) => {
      setAiMessages(prev => [...prev, { role: 'assistant', content: data.response }]);
    },
    onError: () => {
      toast({
        title: "AI Error",
        description: "Failed to get response from AI assistant.",
        variant: "destructive"
      });
    }
  });

  const sendAiMessage = () => {
    if (!aiInput.trim()) return;
    
    const message = aiInput;
    setAiMessages(prev => [...prev, { role: 'user', content: message }]);
    setAiInput("");
    aiChatMutation.mutate(message);
  };

  useEffect(() => {
    if (!selectedProject?.id || !user) return;

    socketRef.current = io(window.location.origin, {
      path: "/socket.io",
    });

    socketRef.current.on("connect", () => {
      console.log("Connected to project server");
      socketRef.current?.emit("join_project", { 
        projectId: selectedProject.id,
        user: { id: user.id, username: user.username }
      });
    });

    socketRef.current.on("project_users_update", (users: {id: string, username: string}[]) => {
      setActiveUsers(users);
    });

    socketRef.current.on("new_project_message", (msg: ProjectMessage) => {
      setMessages(prev => [...prev, msg]);
    });

    return () => {
      socketRef.current?.disconnect();
      setActiveUsers([]);
      setMessages([]);
    };
  }, [selectedProject?.id, user]);

  const sendMessage = () => {
    if (!newMessage.trim() || !socketRef.current || !selectedProject || !user) return;
    
    socketRef.current.emit("send_project_message", {
      projectId: selectedProject.id,
      message: newMessage,
      user: { id: user.id, username: user.username }
    });
    
    setNewMessage("");
  };

  const { data: myProjects, isLoading: isLoadingMyProjects } = useQuery<Project[]>({
    queryKey: ["/api/projects"],
  });

  const { data: publicProjects, isLoading: isLoadingPublicProjects } = useQuery<Project[]>({
    queryKey: ["/api/projects/public"],
  });

  const { data: collaboratedProjects, isLoading: isLoadingCollaboratedProjects } = useQuery<Project[]>({
    queryKey: ["/api/projects/collaborated"],
  });

  // Handle URL query params for project selection
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const projectId = params.get("project");
    
    if (projectId && !selectedProject) {
      const project = 
        myProjects?.find(p => p.id === projectId) || 
        collaboratedProjects?.find(p => p.id === projectId) ||
        publicProjects?.find(p => p.id === projectId);
        
      if (project) {
        setSelectedProject(project);
      }
    }
  }, [myProjects, collaboratedProjects, publicProjects, selectedProject]);

  const { data: projectInvitations, isLoading: isLoadingInvitations } = useQuery<Project[]>({
    queryKey: ["/api/projects/invitations"],
  });

  const { data: followers } = useQuery<User[]>({
    queryKey: [`/api/users/${user?.id}/followers`],
    enabled: !!user?.id,
  });

  const { data: following } = useQuery<User[]>({
    queryKey: ["/api/users", user?.id, "following"],
    queryFn: async () => {
      if (!user) return [];
      const res = await fetch(`/api/users/${user.id}/following`);
      if (!res.ok) throw new Error("Failed to fetch following");
      return res.json();
    },
    enabled: !!user,
  });

  const { data: collaborators } = useQuery<{user: User, status: string}[]>({
    queryKey: [`/api/projects/${selectedProject?.id}/collaborators`],
    enabled: !!selectedProject?.id,
  });

  const { data: host } = useQuery<User>({
    queryKey: [`/api/users/${selectedProject?.userId}`],
    enabled: !!selectedProject?.userId,
  });

  const { data: searchResults } = useQuery<User[]>({
    queryKey: ["/api/users/search", searchQuery],
    queryFn: async () => {
      if (!searchQuery || searchQuery.length < 2) return [];
      const res = await apiRequest("GET", `/api/users/search?q=${encodeURIComponent(searchQuery)}`);
      return await res.json();
    },
    enabled: searchQuery.length >= 2,
  });

  const createProjectMutation = useMutation({
    mutationFn: async (project: InsertProject) => {
      const res = await apiRequest("POST", "/api/projects", project);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects/public"] });
      setIsDialogOpen(false);
      setNewProject({ name: "", description: "", language: "javascript", code: "// Start coding...", isPublic: true });
      toast({
        title: "Project created",
        description: "Start building something amazing!",
      });
    },
  });

  const updateProjectMutation = useMutation({
    mutationFn: async (code: string) => {
      if (!selectedProject) return;
      const res = await apiRequest("PATCH", `/api/projects/${selectedProject.id}`, { code });
      return await res.json();
    },
    onSuccess: (updatedProject) => {
      setSelectedProject(updatedProject);
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects/collaborated"] });
      toast({
        title: "Project saved",
        description: "Your changes have been saved successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Save failed",
        description: "Could not save changes. You might not have permission.",
        variant: "destructive"
      });
    }
  });

  const inviteMutation = useMutation({
    mutationFn: async (userId: string) => {
      await apiRequest("POST", `/api/projects/${selectedProject?.id}/collaborators`, { userId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${selectedProject?.id}/collaborators`] });
      toast({ title: "Invitation sent" });
    },
    onError: () => {
      toast({ 
        title: "Invitation failed", 
        description: "Only the project owner can invite collaborators.",
        variant: "destructive" 
      });
    }
  });

  const removeCollaboratorMutation = useMutation({
    mutationFn: async (userId: string) => {
      await apiRequest("DELETE", `/api/projects/${selectedProject?.id}/collaborators/${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/projects/${selectedProject?.id}/collaborators`] });
      toast({ title: "Collaborator removed" });
    },
    onError: () => {
      toast({ 
        title: "Action failed", 
        description: "Only the project owner can remove collaborators.",
        variant: "destructive" 
      });
    }
  });

  const respondToInvitationMutation = useMutation({
    mutationFn: async ({ projectId, status }: { projectId: string, status: 'accepted' | 'rejected' }) => {
      await apiRequest("POST", `/api/projects/${projectId}/collaborators/respond`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects/collaborated"] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects/invitations"] });
      toast({ title: "Response sent" });
    }
  });

  const forkProjectMutation = useMutation({
    mutationFn: async (projectId: string) => {
      const res = await apiRequest("POST", `/api/projects/${projectId}/fork`, {});
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      toast({
        title: "Project forked",
        description: "You now have a copy of this project.",
      });
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: async (projectId: string) => {
      await apiRequest("DELETE", `/api/projects/${projectId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      if (selectedProject?.id === projectToDelete?.id) {
        setSelectedProject(null);
      }
      setProjectToDelete(null);
      toast({
        title: "Project deleted",
        description: "The project has been permanently deleted.",
      });
    },
    onError: () => {
      toast({
        title: "Delete failed",
        description: "Could not delete the project. Please try again.",
        variant: "destructive"
      });
    }
  });

  const followMutation = useMutation({
    mutationFn: async (userId: string) => {
      await apiRequest("POST", `/api/users/${userId}/follow`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", user?.id, "following"] });
      toast({ title: "Followed", description: "You are now following this user." });
    },
  });

  const unfollowMutation = useMutation({
    mutationFn: async (userId: string) => {
      await apiRequest("POST", `/api/users/${userId}/unfollow`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", user?.id, "following"] });
      toast({ title: "Unfollowed", description: "You have unfollowed this user." });
    },
  });

  const isFollowing = (userId: string) => {
    return following?.some(u => u.id === userId);
  };

  const handleCreateProject = () => {
    createProjectMutation.mutate(newProject);
  };

  const handleDownload = async () => {
    if (!selectedProject) return;

    try {
      const zip = new JSZip();
      let files: { name: string; content: string }[] = [];

      try {
        files = JSON.parse(selectedProject.code || "[]");
      } catch (e) {
        // If not JSON, treat as single file
        files = [{ name: "main.js", content: selectedProject.code || "" }];
      }

      if (!Array.isArray(files)) {
         files = [{ name: "main.js", content: selectedProject.code || "" }];
      }

      files.forEach(file => {
        zip.file(file.name, file.content);
      });

      const content = await zip.generateAsync({ type: "blob" });
      saveAs(content, `${selectedProject.name.replace(/\s+/g, "-").toLowerCase()}.zip`);
      
      toast({
        title: "Download started",
        description: "Your project files are being downloaded.",
      });
    } catch (error) {
      console.error("Download failed:", error);
      toast({
        title: "Download failed",
        description: "Could not download project files.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold mb-1">CodeHub Workspace</h1>
          <p className="text-muted-foreground text-sm">Collaborate, build, and share your projects.</p>
        </div>
        
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary hover:bg-primary/90">
              <Plus size={18} className="mr-2" />
              New Project
            </Button>
          </DialogTrigger>
          <DialogContent className="glass-panel border-white/10">
            <DialogHeader>
              <DialogTitle>Create New Project</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Project Name</Label>
                <Input 
                  value={newProject.name} 
                  onChange={(e) => setNewProject({...newProject, name: e.target.value})}
                  className="bg-black/20 border-white/10"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea 
                  value={newProject.description || ""} 
                  onChange={(e) => setNewProject({...newProject, description: e.target.value})}
                  className="bg-black/20 border-white/10"
                />
              </div>
              <div className="space-y-2">
                <Label>Language</Label>
                <select 
                  className="flex h-10 w-full rounded-md border border-white/10 bg-black/20 px-3 py-2 text-sm"
                  value={newProject.language || "javascript"}
                  onChange={(e) => setNewProject({...newProject, language: e.target.value})}
                >
                  <option value="javascript">JavaScript</option>
                  <option value="python">Python</option>
                  <option value="typescript">TypeScript</option>
                  <option value="html">HTML</option>
                </select>
              </div>
              <Button onClick={handleCreateProject} className="w-full bg-primary" disabled={createProjectMutation.isPending}>
                {createProjectMutation.isPending ? "Creating..." : "Create Project"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

            <ResizablePanelGroup direction="horizontal" className="h-full min-h-0 gap-6 rounded-lg border-0">
        {/* Project List */}
        <ResizablePanel defaultSize={25} minSize={20} maxSize={40}>
          {/* Project List */}
        <Card className="glass-card border-0 flex flex-col min-h-0 h-full">
          <Tabs defaultValue="my-projects" className="flex-1 flex flex-col min-h-0">
            <div className="p-4 border-b border-white/5">
              <TabsList className="w-full bg-black/20">
                <TabsTrigger value="my-projects" className="flex-1">My Projects</TabsTrigger>
                <TabsTrigger value="collaborated" className="flex-1">Collaborated</TabsTrigger>
                <TabsTrigger value="requests" className="flex-1 relative">
                  Requests
                  {projectInvitations && projectInvitations.length > 0 && (
                    <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full animate-pulse" />
                  )}
                </TabsTrigger>
                <TabsTrigger value="public" className="flex-1">Public</TabsTrigger>
              </TabsList>
            </div>
            
            <TabsContent value="my-projects" className="flex-1 overflow-y-auto p-4 space-y-3 m-0">
              {isLoadingMyProjects ? (
                <div className="flex justify-center py-8"><Loader2 className="animate-spin text-muted-foreground" /></div>
              ) : myProjects?.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">No projects yet. Create one!</div>
              ) : (
                myProjects?.map((project) => (
                  <div 
                    key={project.id}
                    onClick={() => setSelectedProject(project)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all hover:bg-white/5 group relative ${
                      selectedProject?.id === project.id 
                        ? "bg-primary/10 border-primary/50" 
                        : "bg-black/20 border-white/5"
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold truncate pr-6">{project.name}</h3>
                      <Badge variant="outline" className="text-[10px] h-5">{project.language}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{project.description || "No description"}</p>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Clock size={12} /> {formatDistanceToNow(new Date(project.updatedAt || new Date()), { addSuffix: true })}</span>
                      {project.forkedFrom && <span className="flex items-center gap-1 text-primary"><GitBranch size={12} /> Fork</span>}
                    </div>
                    
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/20 hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation();
                        setProjectToDelete(project);
                      }}
                    >
                      <Trash2 size={14} />
                    </Button>
                  </div>
                ))
              )}
            </TabsContent>

            <Dialog open={!!projectToDelete} onOpenChange={(open) => !open && setProjectToDelete(null)}>
              <DialogContent className="glass-panel border-white/10">
                <DialogHeader>
                  <DialogTitle>Delete Project</DialogTitle>
                  <DialogDescription>
                    Are you sure you want to delete "{projectToDelete?.name}"? This action cannot be undone.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setProjectToDelete(null)}>Cancel</Button>
                  <Button 
                    variant="destructive" 
                    onClick={() => projectToDelete && deleteProjectMutation.mutate(projectToDelete.id)}
                    disabled={deleteProjectMutation.isPending}
                  >
                    {deleteProjectMutation.isPending ? "Deleting..." : "Delete"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <TabsContent value="requests" className="flex-1 overflow-y-auto p-4 space-y-3 m-0">
              {isLoadingInvitations ? (
                <div className="flex justify-center py-8"><Loader2 className="animate-spin text-muted-foreground" /></div>
              ) : projectInvitations?.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">No pending requests.</div>
              ) : (
                projectInvitations?.map((project) => (
                  <div 
                    key={project.id}
                    className="p-4 rounded-xl border bg-primary/5 border-primary/20"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold truncate">{project.name}</h3>
                      <Badge variant="outline" className="text-[10px] h-5">{project.language}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3">Invited to collaborate</p>
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        className="h-7 text-xs flex-1"
                        onClick={() => respondToInvitationMutation.mutate(
                          { projectId: project.id, status: 'accepted' },
                          {
                            onSuccess: () => {
                              // Don't auto-select, let them go to "Collaborated" tab
                              toast({ title: "Collaboration accepted", description: `You can now find ${project.name} in the Collaborated tab.` });
                            }
                          }
                        )}
                      >
                        Accept
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline" 
                        className="h-7 text-xs flex-1"
                        onClick={() => respondToInvitationMutation.mutate({ projectId: project.id, status: 'rejected' })}
                      >
                        Decline
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </TabsContent>

            <TabsContent value="collaborated" className="flex-1 overflow-y-auto p-4 space-y-3 m-0">
              {/* Active Collaborations */}
              {isLoadingCollaboratedProjects ? (
                <div className="flex justify-center py-8"><Loader2 className="animate-spin text-muted-foreground" /></div>
              ) : collaboratedProjects?.length === 0 && (!projectInvitations || projectInvitations.length === 0) ? (
                <div className="text-center text-muted-foreground py-8">No collaborated projects yet.</div>
              ) : (
                collaboratedProjects?.map((project) => (
                  <div 
                    key={project.id}
                    onClick={() => setSelectedProject(project)}
                    className={`p-4 rounded-xl border cursor-pointer transition-all hover:bg-white/5 ${
                      selectedProject?.id === project.id 
                        ? "bg-primary/10 border-primary/50" 
                        : "bg-black/20 border-white/5"
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold truncate">{project.name}</h3>
                      <Badge variant="outline" className="text-[10px] h-5">{project.language}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{project.description || "No description"}</p>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Clock size={12} /> {formatDistanceToNow(new Date(project.updatedAt || new Date()), { addSuffix: true })}</span>
                      <span className="flex items-center gap-1 text-primary"><Users size={12} /> Collab</span>
                    </div>
                  </div>
                ))
              )}
            </TabsContent>

            <TabsContent value="public" className="flex-1 overflow-y-auto p-4 space-y-3 m-0">
              {isLoadingPublicProjects ? (
                <div className="flex justify-center py-8"><Loader2 className="animate-spin text-muted-foreground" /></div>
              ) : (
                publicProjects?.map((project) => (
                  <div 
                    key={project.id}
                    className="p-4 rounded-xl border bg-black/20 border-white/5 transition-all hover:bg-white/5"
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold truncate">{project.name}</h3>
                      <Badge variant="outline" className="text-[10px] h-5">{project.language}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 mb-3">{project.description || "No description"}</p>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Star size={12} /> {project.stars}</span>
                      </div>
                      <Button 
                        size="sm" 
                        variant="secondary" 
                        className="h-7 text-xs"
                        onClick={() => forkProjectMutation.mutate(project.id)}
                        disabled={forkProjectMutation.isPending}
                      >
                        <Copy size={12} className="mr-1" /> Fork
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </TabsContent>
          </Tabs>
        </Card>
        </ResizablePanel>

        <ResizableHandle withHandle className="bg-white/10" />

        {/* Editor Area */}
        <ResizablePanel defaultSize={75}>
          {/* Editor Area */}
        <Card className="glass-card border-0 flex flex-col overflow-hidden min-h-[500px] h-full">
          {selectedProject ? (
            <div className="flex-1 flex flex-col min-h-0">
              <div className="p-4 border-b border-white/5 flex justify-between items-center bg-black/20">
                <div className="flex items-center gap-3">
                  <h2 className="font-semibold">{selectedProject.name}</h2>
                  <Badge variant="secondary" className="text-xs">{selectedProject.language}</Badge>
                  <Badge variant="outline" className="text-xs bg-green-500/10 text-green-500 border-green-500/20 flex items-center gap-1">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                    Live
                  </Badge>
                  <LastUpdatedInfo userId={selectedProject.lastUpdatedBy} updatedAt={selectedProject.updatedAt} />
                </div>
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant={isChatOpen ? "default" : "ghost"}
                    onClick={() => setIsChatOpen(!isChatOpen)}
                  >
                    <MessageSquare size={16} className="mr-2" /> 
                    Chat
                  </Button>
                  <Button 
                    size="sm" 
                    variant="ghost"
                    onClick={handleDownload}
                  >
                    <Download size={16} className="mr-2" /> 
                    Download
                  </Button>
                  <Dialog open={isCollaboratorsOpen} onOpenChange={setIsCollaboratorsOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="ghost"><Users size={16} className="mr-2" /> Collaborate</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Manage Collaborators</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        {host && (
                          <div>
                            <h4 className="text-sm font-medium mb-2">Host</h4>
                            <div className="flex items-center justify-between p-2 bg-primary/10 rounded border border-primary/20">
                              <div className="flex items-center gap-2">
                                <Avatar className="h-8 w-8">
                                  <AvatarImage src={host.avatar || undefined} />
                                  <AvatarFallback>{host.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <div className="flex flex-col">
                                  <span className="font-medium text-sm">{host.username}</span>
                                  <span className="text-[10px] text-muted-foreground">Owner</span>
                                </div>
                              </div>
                              {host.id !== user?.id && (
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  className="h-6 w-6 text-muted-foreground hover:text-primary"
                                  onClick={() => {
                                    if (isFollowing(host.id)) {
                                      unfollowMutation.mutate(host.id);
                                    } else {
                                      followMutation.mutate(host.id);
                                    }
                                  }}
                                  title={isFollowing(host.id) ? "Unfollow" : "Follow"}
                                >
                                  {isFollowing(host.id) ? <UserMinus size={14} /> : <UserPlus size={14} />}
                                </Button>
                              )}
                            </div>
                          </div>
                        )}

                        <div>
                          <h4 className="text-sm font-medium mb-2">
                            Current Collaborators 
                            {collaborators && collaborators.length > 0 && (
                              <span className="ml-2 text-xs text-muted-foreground">({collaborators.length})</span>
                            )}
                          </h4>
                          <div className="space-y-2">
                            {collaborators?.map(({ user: collaborator, status }) => (
                              <div key={collaborator.id} className="flex items-center justify-between p-2 bg-secondary/20 rounded">
                                <div className="flex items-center gap-2">
                                  <Avatar className="h-8 w-8">
                                    <AvatarImage src={collaborator.avatar || undefined} />
                                    <AvatarFallback>{collaborator.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                                  </Avatar>
                                  <span>{collaborator.username}</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <Badge variant={status === 'accepted' ? 'default' : 'secondary'}>{status}</Badge>
                                  
                                  {collaborator.id !== user?.id && (
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-6 w-6 text-muted-foreground hover:text-primary"
                                      onClick={() => {
                                        if (isFollowing(collaborator.id)) {
                                          unfollowMutation.mutate(collaborator.id);
                                        } else {
                                          followMutation.mutate(collaborator.id);
                                        }
                                      }}
                                      title={isFollowing(collaborator.id) ? "Unfollow" : "Follow"}
                                    >
                                      {isFollowing(collaborator.id) ? <UserMinus size={14} /> : <UserPlus size={14} />}
                                    </Button>
                                  )}

                                  {selectedProject?.userId === user?.id && (
                                    <Button
                                      size="icon"
                                      variant="ghost"
                                      className="h-6 w-6 text-muted-foreground hover:text-destructive"
                                      onClick={() => removeCollaboratorMutation.mutate(collaborator.id)}
                                    >
                                      <Trash2 size={14} />
                                    </Button>
                                  )}
                                </div>
                              </div>
                            ))}
                            {(!collaborators || collaborators.length === 0) && <p className="text-sm text-muted-foreground">No collaborators yet.</p>}
                          </div>
                        </div>
                        {selectedProject?.userId === user?.id && (
                        <div>
                          <h4 className="text-sm font-medium mb-2">Invite Collaborators</h4>
                          <div className="relative mb-3">
                            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                              placeholder="Search users..."
                              className="pl-8 bg-black/20 border-white/10"
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                            />
                          </div>
                          <ScrollArea className="h-[200px]">
                            <div className="space-y-2">
                              {searchQuery.length >= 2 && searchResults?.map(user => (
                                <div key={user.id} className="flex items-center justify-between p-2 hover:bg-secondary/20 rounded">
                                  <div className="flex items-center gap-2">
                                    <Avatar className="h-8 w-8">
                                      <AvatarImage src={user.avatar || undefined} />
                                      <AvatarFallback>{user.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                    <span>{user.username}</span>
                                  </div>
                                  <Button 
                                    size="sm" 
                                    variant="ghost"
                                    onClick={() => inviteMutation.mutate(user.id)}
                                    disabled={collaborators?.some(c => c.user.id === user.id)}
                                  >
                                    {collaborators?.some(c => c.user.id === user.id) ? "Invited" : "Invite"}
                                  </Button>
                                </div>
                              ))}
                              {(!searchQuery || searchQuery.length < 2) && followers?.map(follower => (
                                <div key={follower.id} className="flex items-center justify-between p-2 hover:bg-secondary/20 rounded">
                                  <div className="flex items-center gap-2">
                                    <Avatar className="h-8 w-8">
                                      <AvatarImage src={follower.avatar || undefined} />
                                      <AvatarFallback>{follower.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                    <span>{follower.username}</span>
                                  </div>
                                  <Button 
                                    size="sm" 
                                    variant="ghost"
                                    onClick={() => inviteMutation.mutate(follower.id)}
                                    disabled={collaborators?.some(c => c.user.id === follower.id)}
                                  >
                                    {collaborators?.some(c => c.user.id === follower.id) ? "Invited" : "Invite"}
                                  </Button>
                                </div>
                              ))}
                            </div>
                          </ScrollArea>
                        </div>
                        )}
                      </div>
                    </DialogContent>
                  </Dialog>

                  <div className="h-6 w-px bg-white/10 mx-2" />

                  <div className="flex bg-black/20 p-1 rounded-lg">
                    <button
                      onClick={() => setActiveTab("code")}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                        activeTab === "code" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Code
                    </button>
                    <button
                      onClick={() => setActiveTab("whiteboard")}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                        activeTab === "whiteboard" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Whiteboard
                    </button>
                  </div>
                </div>
              </div>
              <div className="flex-1 min-h-0 relative flex">
                <div className={`flex-1 min-w-0 transition-all duration-300 ${isChatOpen ? 'mr-80' : ''}`}>
                  {activeTab === "code" ? (
                    <CodeEditor 
                      project={selectedProject} 
                      onSave={(code) => updateProjectMutation.mutate(code)}
                      socket={socketRef.current}
                      activeUsers={activeUsers}
                    />
                  ) : (
                    <Whiteboard 
                      socket={socketRef.current}
                      projectId={selectedProject.id}
                    />
                  )}
                </div>
                
                {/* Chat Sidebar */}
                <div className={`absolute top-0 right-0 bottom-0 w-80 bg-black/40 border-l border-white/10 backdrop-blur-xl transition-transform duration-300 transform ${isChatOpen ? 'translate-x-0' : 'translate-x-full'}`}>
                  <div className="flex flex-col h-full">
                    <div className="p-2 border-b border-white/10">
                      <div className="flex bg-black/20 p-1 rounded-lg">
                        <button
                          onClick={() => setChatMode('project')}
                          className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-sm font-medium rounded-md transition-colors ${
                            chatMode === 'project' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          <MessageSquare size={14} />
                          Team
                        </button>
                        <button
                          onClick={() => setChatMode('ai')}
                          className={`flex-1 flex items-center justify-center gap-2 py-1.5 text-sm font-medium rounded-md transition-colors ${
                            chatMode === 'ai' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          <Bot size={14} />
                          AI Assistant
                        </button>
                      </div>
                    </div>
                    
                    {chatMode === 'project' ? (
                      <>
                        <ScrollArea className="flex-1 p-4">
                          <div className="space-y-4">
                            {messages.map((msg) => (
                              <div key={msg.id} className={`flex flex-col ${msg.sender.id === user?.id ? 'items-end' : 'items-start'}`}>
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-xs font-medium text-muted-foreground">{msg.sender.username}</span>
                                  <span className="text-[10px] text-muted-foreground/50">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                                <div className={`px-3 py-2 rounded-lg text-sm max-w-[85%] ${
                                  msg.sender.id === user?.id 
                                    ? 'bg-primary text-primary-foreground rounded-tr-none' 
                                    : 'bg-white/10 rounded-tl-none'
                                }`}>
                                  {msg.text}
                                </div>
                              </div>
                            ))}
                            {messages.length === 0 && (
                              <div className="text-center text-muted-foreground text-sm py-8">
                                No messages yet. Start the conversation!
                              </div>
                            )}
                          </div>
                        </ScrollArea>

                        <div className="p-4 border-t border-white/10 bg-black/20">
                          <form 
                            onSubmit={(e) => {
                              e.preventDefault();
                              sendMessage();
                            }}
                            className="flex gap-2"
                          >
                            <Input 
                              value={newMessage}
                              onChange={(e) => setNewMessage(e.target.value)}
                              placeholder="Type a message..."
                              className="bg-white/5 border-white/10"
                            />
                            <Button type="submit" size="icon" disabled={!newMessage.trim()}>
                              <Send size={16} />
                            </Button>
                          </form>
                        </div>
                      </>
                    ) : (
                      <>
                        <ScrollArea className="flex-1 p-4">
                          <div className="space-y-4">
                            {aiMessages.length === 0 && (
                              <div className="flex flex-col items-center justify-center text-center py-8 space-y-3">
                                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                                  <Sparkles className="text-primary" size={24} />
                                </div>
                                <div>
                                  <h4 className="font-medium">AI Assistant</h4>
                                  <p className="text-xs text-muted-foreground mt-1">Ask me to explain code, find bugs, or suggest improvements.</p>
                                </div>
                              </div>
                            )}
                            
                            {aiMessages.map((msg, idx) => (
                              <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-xs font-medium text-muted-foreground">
                                    {msg.role === 'user' ? 'You' : 'AI Assistant'}
                                  </span>
                                </div>
                                <div className={`px-3 py-2 rounded-lg text-sm max-w-[90%] ${
                                  msg.role === 'user'
                                    ? 'bg-primary text-primary-foreground rounded-tr-none' 
                                    : 'bg-white/10 rounded-tl-none'
                                }`}>
                                  {msg.content}
                                </div>
                              </div>
                            ))}
                            
                            {aiChatMutation.isPending && (
                              <div className="flex flex-col items-start">
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="text-xs font-medium text-muted-foreground">AI Assistant</span>
                                </div>
                                <div className="bg-white/10 rounded-lg rounded-tl-none px-4 py-3">
                                  <div className="flex gap-1">
                                    <span className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                                    <span className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                                    <span className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </ScrollArea>

                        <div className="p-4 border-t border-white/10 bg-black/20">
                          <form 
                            onSubmit={(e) => {
                              e.preventDefault();
                              sendAiMessage();
                            }}
                            className="flex gap-2"
                          >
                            <Input 
                              value={aiInput}
                              onChange={(e) => setAiInput(e.target.value)}
                              placeholder="Ask AI assistant..."
                              className="bg-white/5 border-white/10"
                              disabled={aiChatMutation.isPending}
                            />
                            <Button type="submit" size="icon" disabled={!aiInput.trim() || aiChatMutation.isPending}>
                              <Send size={16} />
                            </Button>
                          </form>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8 text-center">
              <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mb-4">
                <GitBranch size={32} className="opacity-50" />
              </div>
              <h3 className="text-lg font-medium mb-2">Select a Project</h3>
              <p className="max-w-xs mx-auto">Choose a project from the sidebar or create a new one to start coding.</p>
            </div>
          )}
        </Card>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}

