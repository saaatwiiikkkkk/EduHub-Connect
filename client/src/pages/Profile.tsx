import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from "recharts";
import defaultAvatar from "@assets/generated_images/3d_student_avatar.png";
import { MapPin, Link as LinkIcon, Mail, Github, Award, Code, Trophy, Star, GitBranch, Edit2, Instagram, Linkedin, Plus, Trash2, Upload } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Skill, Project, User, CloneRequest } from "@shared/schema";
import { Loader2 } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useRoute, useLocation } from "wouter";

export function Profile() {
  const { user: currentUser } = useAuth();
  const [match, params] = useRoute("/profile/:id?");
  const [location] = useLocation();
  const userId = params?.id;
  
  // Get highlight param from URL
  const searchParams = new URLSearchParams(window.location.search);
  const highlightId = searchParams.get("highlight");
  
  const { data: fetchedUser } = useQuery<User>({
    queryKey: [`/api/users/${userId}`],
    enabled: !!userId && userId !== currentUser?.id,
  });

  const user = userId ? (userId === currentUser?.id ? currentUser : fetchedUser) : currentUser;
  const isOwnProfile = !userId || userId === currentUser?.id;

  const { toast } = useToast();
  const [isAvatarDialogOpen, setIsAvatarDialogOpen] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isAddSkillOpen, setIsAddSkillOpen] = useState(false);
  const [isAddProjectOpen, setIsAddProjectOpen] = useState(false);
  const [isFollowersOpen, setIsFollowersOpen] = useState(false);
  const [isFollowingOpen, setIsFollowingOpen] = useState(false);
  const [isDeleteAccountDialogOpen, setIsDeleteAccountDialogOpen] = useState(false);
  
  const [editForm, setEditForm] = useState({
    name: user?.name || "",
    bio: user?.bio || "",
    location: user?.location || "",
    instagram: user?.instagram || "",
    linkedin: user?.linkedin || "",
    github: user?.github || "",
  });

  const [newSkill, setNewSkill] = useState({ subject: "", score: [75] });
  const [newProject, setNewProject] = useState({ name: "", description: "", language: "javascript" });

  const { data: followers } = useQuery<User[]>({
    queryKey: [`/api/users/${user?.id}/followers`],
    enabled: !!user?.id,
  });

  const { data: following } = useQuery<User[]>({
    queryKey: [`/api/users/${user?.id}/following`],
    enabled: !!user?.id,
  });

  const AVATAR_OPTIONS = [
    { name: "Default", url: defaultAvatar },
    { name: "Male 1", url: "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" },
    { name: "Male 2", url: "https://api.dicebear.com/7.x/avataaars/svg?seed=John" },
    { name: "Female 1", url: "https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka" },
    { name: "Female 2", url: "https://api.dicebear.com/7.x/avataaars/svg?seed=Jane" },
  ];

  const updateAvatarMutation = useMutation({
    mutationFn: async (avatarUrl: string) => {
      const res = await apiRequest("PATCH", "/api/user", { avatar: avatarUrl });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stories"] });
      queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects"] });
      
      setIsAvatarDialogOpen(false);
      toast({
        title: "Avatar updated",
        description: "Your profile picture has been updated successfully.",
      });
    },
  });
  const uploadAvatarMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("images", file);
      
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      
      if (!res.ok) throw new Error("Upload failed");
      
      const data = await res.json();
      return data.urls[0];
    },
    onSuccess: (url) => {
      updateAvatarMutation.mutate(url);
    },
    onError: () => {
      toast({
        title: "Upload failed",
        description: "Failed to upload image. Please try again.",
        variant: "destructive",
      });
    }
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: typeof editForm) => {
      const res = await apiRequest("PATCH", "/api/user", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      setIsEditProfileOpen(false);
      toast({
        title: "Profile updated",
        description: "Your profile information has been saved.",
      });
    },
  });

  const deleteAccountMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/user");
    },
    onSuccess: () => {
      window.location.href = "/auth";
    },
  });

  const addSkillMutation = useMutation({
    mutationFn: async (data: { subject: string; score: number }) => {
      const res = await apiRequest("POST", "/api/skills", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["skills"] });
      setIsAddSkillOpen(false);
      setNewSkill({ subject: "", score: [75] });
      toast({
        title: "Skill added",
        description: "Your skill matrix has been updated.",
      });
    },
  });

  const addProjectMutation = useMutation({
    mutationFn: async (data: typeof newProject) => {
      const res = await apiRequest("POST", "/api/projects", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      setIsAddProjectOpen(false);
      setNewProject({ name: "", description: "", language: "javascript" });
      toast({
        title: "Project added",
        description: "Your project has been added to your profile.",
      });
    },
  });

  const deleteSkillMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/skills/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["skills"] });
      toast({
        title: "Skill deleted",
        description: "The skill has been removed from your matrix.",
      });
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/projects/${id}`);
    },
    onSuccess: (_, id) => {
      console.log("Project deleted successfully, updating cache for ID:", id);
      queryClient.setQueryData(["projects"], (oldData: Project[] | undefined) => {
        if (!oldData) return [];
        const newData = oldData.filter(p => p.id !== id);
        console.log("Old projects:", oldData.length, "New projects:", newData.length);
        return newData;
      });
      // queryClient.invalidateQueries({ queryKey: ["projects"] });
      toast({
        title: "Project deleted",
        description: "The project has been removed.",
      });
    },
  });

  const createCloneRequestMutation = useMutation({
    mutationFn: async (projectId: string) => {
      await apiRequest("POST", `/api/projects/${projectId}/clone-request`);
    },
    onSuccess: () => {
      toast({ title: "Request sent", description: "The owner has been notified." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to send request.", variant: "destructive" });
    }
  });

  const { data: skills, isLoading: isLoadingSkills } = useQuery<Skill[]>({
    queryKey: ["skills"],
    queryFn: async () => {
      const res = await fetch("/api/skills");
      if (!res.ok) throw new Error("Failed to fetch skills");
      return res.json();
    },
  });

  const { data: projects, isLoading: isLoadingProjects } = useQuery<Project[]>({
    queryKey: ["projects", user?.id],
    queryFn: async () => {
      const endpoint = user?.id === currentUser?.id ? "/api/projects" : `/api/users/${user?.id}/projects`;
      const res = await fetch(endpoint);
      if (!res.ok) throw new Error("Failed to fetch projects");
      return res.json();
    },
    enabled: !!user?.id,
  });

  const { data: sentRequests } = useQuery<CloneRequest[]>({
    queryKey: ["/api/user/clone-requests/sent"],
    enabled: !isOwnProfile,
  });

  useEffect(() => {
    if (highlightId && !isLoadingProjects) {
      setTimeout(() => {
        const element = document.getElementById(`project-${highlightId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 100);
    }
  }, [highlightId, isLoadingProjects]);

  const chartData = skills?.map(skill => ({
    subject: skill.subject,
    A: skill.score,
    fullMark: skill.fullMark || 150
  })) || [];

  // Calculate badges based on points
  const badges = [];
  if ((user?.points || 0) > 10) badges.push({ name: "Contributor", icon: Trophy, color: "text-yellow-500", bg: "bg-yellow-500/10" });
  if ((user?.points || 0) > 50) badges.push({ name: "Code Master", icon: Code, color: "text-blue-500", bg: "bg-blue-500/10" });
  if ((user?.points || 0) > 100) badges.push({ name: "Expert", icon: Star, color: "text-purple-500", bg: "bg-purple-500/10" });

  return (
    <div className="space-y-6">
      {/* Header Profile Card */}
      <div className="glass-panel rounded-2xl p-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-r from-primary/20 via-purple-500/20 to-blue-500/20"></div>
        <div className="relative pt-12 flex flex-col md:flex-row gap-6 items-end md:items-start">
          <div className="relative group">
            <div className="w-32 h-32 rounded-2xl p-1 bg-background/50 backdrop-blur-md shadow-2xl">
              <Avatar className="w-full h-full rounded-xl">
                <AvatarImage src={user?.avatar || defaultAvatar} />
                <AvatarFallback>{user?.username.substring(0, 2).toUpperCase()}</AvatarFallback>
              </Avatar>
            </div>
            {isOwnProfile && (
            <Dialog open={isAvatarDialogOpen} onOpenChange={setIsAvatarDialogOpen}>
              <DialogTrigger asChild>
                <Button 
                  size="icon" 
                  variant="secondary" 
                  className="absolute -bottom-2 -right-2 rounded-full shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Edit2 size={16} />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Choose Avatar</DialogTitle>
                  <DialogDescription>Select an avatar that best represents you.</DialogDescription>
                </DialogHeader>
                <div className="grid grid-cols-3 gap-4 py-4">
                  {AVATAR_OPTIONS.map((option) => (
                    <div 
                      key={option.name} 
                      className="flex flex-col items-center gap-2 cursor-pointer p-2 rounded-lg hover:bg-white/5 transition-colors"
                      onClick={() => updateAvatarMutation.mutate(option.url)}
                    >
                      <Avatar className="w-16 h-16 border-2 border-transparent hover:border-primary transition-all">
                        <AvatarImage src={option.url} />
                        <AvatarFallback>{option.name[0]}</AvatarFallback>
                      </Avatar>
                      <span className="text-xs text-muted-foreground">{option.name}</span>
                    </div>
                  ))}
                </div>

                <div className="relative my-2">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-white/10" />
                  </div>
                  <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-background px-2 text-muted-foreground">Or upload custom</span>
                  </div>
                </div>

                <div className="mt-4 flex justify-center">
                  <div className="flex items-center gap-4">
                    <Input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      id="avatar-upload"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          uploadAvatarMutation.mutate(file);
                        }
                      }}
                    />
                    <Label
                      htmlFor="avatar-upload"
                      className="flex items-center gap-2 cursor-pointer px-4 py-2 bg-secondary hover:bg-secondary/80 rounded-md transition-colors text-sm font-medium"
                    >
                      {uploadAvatarMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload size={16} />
                      )}
                      Upload Image
                    </Label>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
            )}
          </div>
          
          <div className="flex-1 space-y-2 text-center md:text-left">
            <h1 className="text-3xl font-display font-bold">{user?.name || user?.username}</h1>
            <p className="text-muted-foreground text-lg">{user?.role || "Student"}</p>
            {user?.bio && <p className="text-sm text-white/80 max-w-md">{user.bio}</p>}
            <div className="flex flex-wrap justify-center md:justify-start gap-4 text-sm text-muted-foreground pt-2">
              {user?.location && <span className="flex items-center gap-1"><MapPin size={16} /> {user.location}</span>}
              <span className="flex items-center gap-1"><Mail size={16} /> {user?.username}@edu.hub</span>
              {user?.github && <a href={user.github} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-primary"><Github size={16} /> GitHub</a>}
              {user?.linkedin && <a href={user.linkedin} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-primary"><Linkedin size={16} /> LinkedIn</a>}
              {user?.instagram && <a href={user.instagram} target="_blank" rel="noreferrer" className="flex items-center gap-1 hover:text-primary"><Instagram size={16} /> Instagram</a>}
            </div>
          </div>
          <div className="flex gap-3">
            <Dialog open={isFollowersOpen} onOpenChange={setIsFollowersOpen}>
              <DialogTrigger asChild>
                <div className="text-center px-4 py-2 bg-primary/10 rounded-lg cursor-pointer hover:bg-primary/20 transition-colors">
                  <div className="text-2xl font-bold text-primary">{followers?.length || 0}</div>
                  <div className="text-xs text-muted-foreground">Followers</div>
                </div>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Followers</DialogTitle>
                </DialogHeader>
                <ScrollArea className="h-[300px] pr-4">
                  <div className="space-y-4">
                    {followers?.length === 0 ? (
                      <p className="text-center text-muted-foreground py-8">No followers yet</p>
                    ) : (
                      followers?.map((follower) => (
                        <div key={follower.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5">
                          <Avatar>
                            <AvatarImage src={follower.avatar || undefined} />
                            <AvatarFallback>{follower.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{follower.name || follower.username}</p>
                            <p className="text-xs text-muted-foreground">@{follower.username}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </DialogContent>
            </Dialog>

            <Dialog open={isFollowingOpen} onOpenChange={setIsFollowingOpen}>
              <DialogTrigger asChild>
                <div className="text-center px-4 py-2 bg-primary/10 rounded-lg cursor-pointer hover:bg-primary/20 transition-colors">
                  <div className="text-2xl font-bold text-primary">{following?.length || 0}</div>
                  <div className="text-xs text-muted-foreground">Following</div>
                </div>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Following</DialogTitle>
                </DialogHeader>
                <ScrollArea className="h-[300px] pr-4">
                  <div className="space-y-4">
                    {following?.length === 0 ? (
                      <p className="text-center text-muted-foreground py-8">Not following anyone yet</p>
                    ) : (
                      following?.map((followedUser) => (
                        <div key={followedUser.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-white/5">
                          <Avatar>
                            <AvatarImage src={followedUser.avatar || undefined} />
                            <AvatarFallback>{followedUser.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium">{followedUser.name || followedUser.username}</p>
                            <p className="text-xs text-muted-foreground">@{followedUser.username}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </DialogContent>
            </Dialog>

            <div className="text-center px-4 py-2 bg-primary/10 rounded-lg">
              <div className="text-2xl font-bold text-primary">{user?.points || 0}</div>
              <div className="text-xs text-muted-foreground">Points</div>
            </div>
            
            {isOwnProfile && (
            <Dialog open={isEditProfileOpen} onOpenChange={setIsEditProfileOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="border-white/10 hover:bg-white/5">Edit Profile</Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Edit Profile</DialogTitle>
                  <DialogDescription>
                    Update your profile information visible to other users.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="name" className="text-right">
                      Name
                    </Label>
                    <Input
                      id="name"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="bio" className="text-right">
                      Bio
                    </Label>
                    <Textarea
                      id="bio"
                      value={editForm.bio}
                      onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="location" className="text-right">
                      Location
                    </Label>
                    <Input
                      id="location"
                      value={editForm.location}
                      onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                      className="col-span-3"
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="instagram" className="text-right">
                      Instagram
                    </Label>
                    <Input
                      id="instagram"
                      value={editForm.instagram}
                      onChange={(e) => setEditForm({ ...editForm, instagram: e.target.value })}
                      className="col-span-3"
                      placeholder="https://instagram.com/..."
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="linkedin" className="text-right">
                      LinkedIn
                    </Label>
                    <Input
                      id="linkedin"
                      value={editForm.linkedin}
                      onChange={(e) => setEditForm({ ...editForm, linkedin: e.target.value })}
                      className="col-span-3"
                      placeholder="https://linkedin.com/in/..."
                    />
                  </div>
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="github" className="text-right">
                      GitHub
                    </Label>
                    <Input
                      id="github"
                      value={editForm.github}
                      onChange={(e) => setEditForm({ ...editForm, github: e.target.value })}
                      className="col-span-3"
                      placeholder="https://github.com/..."
                    />
                  </div>
                </div>
                <DialogFooter className="flex justify-between sm:justify-between">
                  <Button 
                    variant="destructive" 
                    type="button" 
                    onClick={() => setIsDeleteAccountDialogOpen(true)}
                  >
                    Delete Account
                  </Button>
                  <Button type="submit" onClick={() => updateProfileMutation.mutate(editForm)}>Save changes</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            )}

            <Dialog open={isDeleteAccountDialogOpen} onOpenChange={setIsDeleteAccountDialogOpen}>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Delete Account</DialogTitle>
                  <DialogDescription>
                    Are you sure you want to delete your account? This action cannot be undone and all your data will be lost.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsDeleteAccountDialogOpen(false)}>Cancel</Button>
                  <Button 
                    variant="destructive" 
                    onClick={() => deleteAccountMutation.mutate()}
                    disabled={deleteAccountMutation.isPending}
                  >
                    {deleteAccountMutation.isPending ? "Deleting..." : "Delete Account"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>


      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Skill Matrix */}
        <Card className="glass-card border-0 col-span-1">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg font-display">Skill Matrix</CardTitle>
            {isOwnProfile && (
            <Dialog open={isAddSkillOpen} onOpenChange={setIsAddSkillOpen}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Edit2 size={16} />
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                  <DialogTitle>Manage Skills</DialogTitle>
                  <DialogDescription>Add new skills or remove existing ones.</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="subject">New Skill Name</Label>
                    <div className="flex gap-2">
                      <Input
                        id="subject"
                        value={newSkill.subject}
                        onChange={(e) => setNewSkill({ ...newSkill, subject: e.target.value })}
                        placeholder="e.g. React"
                      />
                      <Button 
                        onClick={() => addSkillMutation.mutate({ 
                          subject: newSkill.subject, 
                          score: newSkill.score[0] 
                        })}
                        disabled={!newSkill.subject || addSkillMutation.isPending}
                        size="icon"
                      >
                        {addSkillMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus size={16} />}
                      </Button>
                    </div>
                  </div>
                  <div className="grid gap-2">
                    <Label>Proficiency Score: {newSkill.score[0]}</Label>
                    <Slider
                      value={newSkill.score}
                      onValueChange={(val) => setNewSkill({ ...newSkill, score: val })}
                      max={150}
                      step={1}
                    />
                  </div>

                  <div className="border-t border-white/10 pt-4 mt-2">
                    <Label className="mb-2 block">Current Skills</Label>
                    <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                      {skills?.map((skill) => (
                        <div key={skill.id} className="flex items-center justify-between p-2 rounded-md bg-white/5 border border-white/5">
                          <span className="text-sm">{skill.subject} <span className="text-muted-foreground text-xs">({skill.score})</span></span>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-6 w-6 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                            onClick={() => deleteSkillMutation.mutate(skill.id)}
                            disabled={deleteSkillMutation.isPending}
                          >
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      ))}
                      {skills?.length === 0 && <p className="text-sm text-muted-foreground text-center py-2">No skills added yet.</p>}
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
            )}
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full flex items-center justify-center">
              {isLoadingSkills ? (
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              ) : chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart cx="50%" cy="50%" outerRadius="80%" data={chartData}>
                    <PolarGrid stroke="rgba(255,255,255,0.1)" />
                    <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 12 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 150]} tick={false} axisLine={false} />
                    <Radar
                      name={user?.username}
                      dataKey="A"
                      stroke="#8b5cf6"
                      strokeWidth={2}
                      fill="#8b5cf6"
                      fillOpacity={0.3}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-center text-muted-foreground">
                  <p>No skills added yet.</p>
                  {isOwnProfile && <Button variant="link" className="mt-2" onClick={() => setIsAddSkillOpen(true)}>Add Skills</Button>}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Badges & Stats */}
        <div className="col-span-1 md:col-span-2 space-y-6">
          <Card className="glass-card border-0">
            <CardHeader>
              <CardTitle className="text-lg font-display">Badges & Achievements</CardTitle>
            </CardHeader>
            <CardContent>
              {badges.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {badges.map((badge, i) => (
                    <div key={i} className={`p-4 rounded-xl border border-white/5 flex flex-col items-center gap-3 text-center transition-all hover:scale-105 cursor-pointer ${badge.bg}`}>
                      <badge.icon className={`w-8 h-8 ${badge.color}`} />
                      <span className="font-semibold text-sm">{badge.name}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Trophy className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p>Earn points to unlock badges!</p>
                </div>
              )}
            </CardContent>
          </Card>


          <Card className="glass-card border-0">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg font-display">Recent Projects</CardTitle>
              {isOwnProfile && (
              <Dialog open={isAddProjectOpen} onOpenChange={setIsAddProjectOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <Plus size={16} />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Project</DialogTitle>
                    <DialogDescription>Share a new project on your profile.</DialogDescription>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid gap-2">
                      <Label htmlFor="proj-name">Project Name</Label>
                      <Input
                        id="proj-name"
                        value={newProject.name}
                        onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                        placeholder="e.g. EduHub Connect"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="proj-desc">Description</Label>
                      <Input
                        id="proj-desc"
                        value={newProject.description}
                        onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                        placeholder="Brief description of your project"
                      />
                    </div>
                    <div className="grid gap-2">
                      <Label htmlFor="proj-lang">Language</Label>
                      <Input
                        id="proj-lang"
                        value={newProject.language}
                        onChange={(e) => setNewProject({ ...newProject, language: e.target.value })}
                        placeholder="e.g. TypeScript, Python"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button 
                      onClick={() => addProjectMutation.mutate(newProject)}
                      disabled={!newProject.name || addProjectMutation.isPending}
                    >
                      {addProjectMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                      Add Project
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              )}
            </CardHeader>
            <CardContent>
               <div className="space-y-4">
                 {isLoadingProjects ? (
                   <div className="flex justify-center py-4">
                     <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                   </div>
                 ) : projects && projects.length > 0 ? (
                   projects.map((proj) => (
                     <div 
                       key={proj.id} 
                       id={`project-${proj.id}`}
                       className={`flex items-center justify-between p-4 rounded-xl border transition-all duration-500 group ${
                         highlightId === proj.id 
                           ? 'bg-primary/10 border-primary/50 shadow-[0_0_30px_rgba(124,58,237,0.2)] scale-[1.02]' 
                           : 'bg-white/5 border-white/5 hover:border-primary/30'
                       }`}
                     >
                       <div>
                         <h4 className="font-bold mb-1 flex items-center gap-2">
                           <Github size={16} /> {proj.name}
                         </h4>
                         <p className="text-sm text-muted-foreground">{proj.description}</p>
                       </div>
                       <div className="flex items-center gap-4">
                         <div className="flex gap-4 text-sm text-muted-foreground">
                           <span className="flex items-center gap-1"><Star size={14} /> {proj.stars || 0}</span>
                           <span className="flex items-center gap-1"><GitBranch size={14} /> {0}</span>
                         </div>
                         {isOwnProfile ? (
                           <Button
                             variant="ghost"
                             size="icon"
                             className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10"
                             onClick={() => deleteProjectMutation.mutate(proj.id)}
                           >
                             <Trash2 size={14} />
                           </Button>
                         ) : (
                           <Button
                             size="sm"
                             variant={highlightId === proj.id ? "default" : "outline"}
                             className="h-8 text-xs gap-2"
                             onClick={() => createCloneRequestMutation.mutate(proj.id)}
                             disabled={createCloneRequestMutation.isPending || sentRequests?.some(r => r.projectId === proj.id)}
                           >
                             <GitBranch size={14} />
                             {sentRequests?.some(r => r.projectId === proj.id) ? "Request Sent" : "Request Clone"}
                           </Button>
                         )}
                       </div>
                     </div>
                   ))
                 ) : (
                   <div className="text-center py-8 text-muted-foreground">
                     <p>No projects added yet.</p>
                     {isOwnProfile && <Button variant="link" className="mt-2" onClick={() => setIsAddProjectOpen(true)}>Add Project</Button>}
                   </div>
                 )}
               </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
