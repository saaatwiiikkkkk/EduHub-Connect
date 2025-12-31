import { useQuery, useMutation } from "@tanstack/react-query";
import { Guild, GuildMember, GuildAnnouncement, GuildMessage, User } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Plus, Users, MessageSquare, Settings, Shield, ShieldAlert, LogOut, Send, Search, Lock, Unlock, Trash2, Check, X, Pin, FileText, Calendar, Paperclip, Smile, Reply, Edit2, BarChart2 } from "lucide-react";
import { GuildResource, GuildEvent, GuildMessageReaction } from "@shared/schema";
import { useState, useEffect, useRef } from "react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { io, Socket } from "socket.io-client";
import { PollsTab } from "@/components/PollsTab";

export function Community() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedGuildId, setSelectedGuildId] = useState<string | null>(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newGuild, setNewGuild] = useState({ name: "", description: "", isPrivate: false });
  const [searchCode, setSearchCode] = useState("");

  const { data: publicGuilds, isLoading: isLoadingPublic } = useQuery<Guild[]>({
    queryKey: ["/api/guilds"],
  });

  const { data: userGuilds, isLoading: isLoadingUserGuilds } = useQuery<Guild[]>({
    queryKey: ["/api/user/guilds"],
  });

  const searchMutation = useMutation({
    mutationFn: async (code: string) => {
      const res = await apiRequest("GET", `/api/guilds/search?code=${code}`);
      return res.json();
    },
    onSuccess: (data) => {
      setSelectedGuildId(data.id);
      setSearchCode("");
    },
    onError: () => {
      toast({ title: "Guild not found", description: "Please check the ID and try again.", variant: "destructive" });
    }
  });

  const createGuildMutation = useMutation({
    mutationFn: async (data: { name: string, description: string, isPrivate: boolean }) => {
      const res = await apiRequest("POST", "/api/guilds", data);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["/api/guilds"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/guilds"] });
      setIsCreateOpen(false);
      setNewGuild({ name: "", description: "", isPrivate: false });
      setSelectedGuildId(data.id);
      toast({ title: "Guild created", description: "Welcome to your new community!" });
    },
  });

  if (isLoadingPublic || isLoadingUserGuilds) {
    return <div className="flex justify-center items-center h-screen"><Loader2 className="animate-spin w-8 h-8" /></div>;
  }

  if (selectedGuildId) {
    return <GuildView guildId={selectedGuildId} onBack={() => setSelectedGuildId(null)} />;
  }

  return (
    <div className="container mx-auto p-6 max-w-6xl">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Communities</h1>
          <p className="text-muted-foreground mt-1">Join a guild to connect, learn, and grow together.</p>
        </div>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" /> Create Guild
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create a New Guild</DialogTitle>
              <DialogDescription>Start a community for like-minded people.</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Guild Name</Label>
                <Input 
                  value={newGuild.name}
                  onChange={(e) => setNewGuild({ ...newGuild, name: e.target.value })}
                  placeholder="e.g. Python Enthusiasts"
                />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea 
                  value={newGuild.description}
                  onChange={(e) => setNewGuild({ ...newGuild, description: e.target.value })}
                  placeholder="What is this community about?"
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch 
                  id="private-mode"
                  checked={newGuild.isPrivate}
                  onCheckedChange={(checked) => setNewGuild({ ...newGuild, isPrivate: checked })}
                />
                <Label htmlFor="private-mode" className="flex items-center gap-2">
                  {newGuild.isPrivate ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                  Private Guild
                </Label>
              </div>
              <Button 
                className="w-full" 
                onClick={() => createGuildMutation.mutate(newGuild)}
                disabled={createGuildMutation.isPending || !newGuild.name || !newGuild.description}
              >
                {createGuildMutation.isPending ? <Loader2 className="animate-spin mr-2" /> : null}
                Create Guild
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex gap-4 mb-8 max-w-md">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input 
            placeholder="Enter 6-digit Guild ID..." 
            className="pl-10"
            value={searchCode}
            onChange={(e) => setSearchCode(e.target.value.toUpperCase())}
            maxLength={6}
          />
        </div>
        <Button 
          onClick={() => searchMutation.mutate(searchCode)} 
          disabled={searchMutation.isPending || searchCode.length !== 6}
        >
          {searchMutation.isPending ? <Loader2 className="animate-spin w-4 h-4" /> : "Join via ID"}
        </Button>
      </div>

      <Tabs defaultValue="my-guilds" className="space-y-6">
        <TabsList>
          <TabsTrigger value="my-guilds">My Guilds</TabsTrigger>
          <TabsTrigger value="explore">Explore Communities</TabsTrigger>
        </TabsList>

        <TabsContent value="my-guilds">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {userGuilds?.map((guild) => (
              <Card key={guild.id} className="hover:border-primary/50 transition-colors cursor-pointer group" onClick={() => setSelectedGuildId(guild.id)}>
                <CardHeader>
                  <CardTitle className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <span className="group-hover:text-primary transition-colors">{guild.name}</span>
                      {guild.isPrivate && <Lock className="w-4 h-4 text-muted-foreground" />}
                    </div>
                    {guild.hostId === user?.id && <Badge variant="secondary">Host</Badge>}
                  </CardTitle>
                  <CardDescription className="line-clamp-2">{guild.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      <span>View Community</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Shield className="w-4 h-4" />
                      <span>{format(new Date(guild.createdAt), "MMM yyyy")}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            {userGuilds?.length === 0 && (
              <div className="col-span-full text-center py-12 text-muted-foreground">
                You haven't joined any guilds yet. Create one or explore public communities!
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="explore">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {publicGuilds?.map((guild) => (
              <Card key={guild.id} className="hover:border-primary/50 transition-colors cursor-pointer group" onClick={() => setSelectedGuildId(guild.id)}>
                <CardHeader>
                  <CardTitle className="flex justify-between items-start">
                    <div className="flex items-center gap-2">
                      <span className="group-hover:text-primary transition-colors">{guild.name}</span>
                      {guild.isPrivate && <Lock className="w-4 h-4 text-muted-foreground" />}
                    </div>
                    {guild.hostId === user?.id && <Badge variant="secondary">Host</Badge>}
                  </CardTitle>
                  <CardDescription className="line-clamp-2">{guild.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Users className="w-4 h-4" />
                      <span>View Community</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Shield className="w-4 h-4" />
                      <span>{format(new Date(guild.createdAt), "MMM yyyy")}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
            {publicGuilds?.length === 0 && (
              <div className="col-span-full text-center py-12 text-muted-foreground">
                No public guilds found. Be the first to create one!
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ResourcesTab({ guildId, canManage }: { guildId: string, canManage: boolean }) {
  const { toast } = useToast();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newResource, setNewResource] = useState({ title: "", description: "", link: "" });

  const { data: resources, isLoading } = useQuery<(GuildResource & { uploader: User })[]>({
    queryKey: [`/api/guilds/${guildId}/resources`],
  });

  const createResourceMutation = useMutation({
    mutationFn: async (data: typeof newResource) => {
      await apiRequest("POST", `/api/guilds/${guildId}/resources`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/resources`] });
      setIsCreateOpen(false);
      setNewResource({ title: "", description: "", link: "" });
      toast({ title: "Resource Shared" });
    },
  });

  const deleteResourceMutation = useMutation({
    mutationFn: async (resourceId: string) => {
      await apiRequest("DELETE", `/api/guilds/${guildId}/resources/${resourceId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/resources`] });
      toast({ title: "Resource Deleted" });
    },
  });

  if (isLoading) return <Loader2 className="animate-spin" />;

  return (
    <div className="space-y-4 h-full flex flex-col">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <FileText className="w-5 h-5" /> Resources
        </h3>
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-2"><Plus className="w-4 h-4" /> Share Resource</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Share a Resource</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Title</Label>
                <Input value={newResource.title} onChange={(e) => setNewResource({ ...newResource, title: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea value={newResource.description} onChange={(e) => setNewResource({ ...newResource, description: e.target.value })} />
              </div>
              <div className="space-y-2">
                <Label>Link</Label>
                <Input value={newResource.link} onChange={(e) => setNewResource({ ...newResource, link: e.target.value })} placeholder="https://" />
              </div>
              <Button className="w-full" onClick={() => createResourceMutation.mutate(newResource)} disabled={createResourceMutation.isPending}>Share</Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
      <ScrollArea className="flex-1">
        <div className="grid gap-4 pr-4">
          {resources?.map((resource) => (
            <Card key={resource.id}>
              <CardHeader className="py-3">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-base font-medium hover:underline">
                    <a href={resource.link} target="_blank" rel="noopener noreferrer">{resource.title}</a>
                  </CardTitle>
                  {canManage && (
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => deleteResourceMutation.mutate(resource.id)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  )}
                </div>
                <CardDescription className="text-xs">
                  Shared by {resource.uploader.username} • {format(new Date(resource.createdAt), "MMM d, yyyy")}
                </CardDescription>
              </CardHeader>
              <CardContent className="py-2 text-sm">
                {resource.description}
              </CardContent>
            </Card>
          ))}
          {resources?.length === 0 && <p className="text-center text-muted-foreground py-8">No resources shared yet.</p>}
        </div>
      </ScrollArea>
    </div>
  );
}

function EventsTab({ guildId, canManage }: { guildId: string, canManage: boolean }) {
  const { toast } = useToast();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newEvent, setNewEvent] = useState({ title: "", description: "", date: "", location: "" });

  const { data: events, isLoading } = useQuery<(GuildEvent & { organizer: User })[]>({
    queryKey: [`/api/guilds/${guildId}/events`],
  });

  const createEventMutation = useMutation({
    mutationFn: async (data: typeof newEvent) => {
      await apiRequest("POST", `/api/guilds/${guildId}/events`, { ...data, date: new Date(data.date).toISOString() });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/events`] });
      setIsCreateOpen(false);
      setNewEvent({ title: "", description: "", date: "", location: "" });
      toast({ title: "Event Created" });
    },
  });

  const deleteEventMutation = useMutation({
    mutationFn: async (eventId: string) => {
      await apiRequest("DELETE", `/api/guilds/${guildId}/events/${eventId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/events`] });
      toast({ title: "Event Cancelled" });
    },
  });

  if (isLoading) return <Loader2 className="animate-spin" />;

  return (
    <div className="space-y-4 h-full flex flex-col">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Calendar className="w-5 h-5" /> Events
        </h3>
        {canManage && (
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2"><Plus className="w-4 h-4" /> Schedule Event</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Schedule an Event</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input value={newEvent.title} onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea value={newEvent.description} onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Date & Time</Label>
                  <Input type="datetime-local" value={newEvent.date} onChange={(e) => setNewEvent({ ...newEvent, date: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Location (or Link)</Label>
                  <Input value={newEvent.location} onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })} />
                </div>
                <Button 
                  className="w-full" 
                  onClick={() => createEventMutation.mutate(newEvent)} 
                  disabled={createEventMutation.isPending || !newEvent.title || !newEvent.date || !newEvent.location}
                >
                  Schedule
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>
      <ScrollArea className="flex-1">
        <div className="grid gap-4 pr-4">
          {events?.map((event) => (
            <Card key={event.id}>
              <CardHeader className="py-3">
                <div className="flex justify-between items-start">
                  <CardTitle className="text-base font-medium">{event.title}</CardTitle>
                  {canManage && (
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => deleteEventMutation.mutate(event.id)}>
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  )}
                </div>
                <CardDescription className="text-xs flex flex-col gap-1">
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {format(new Date(event.date), "PPP p")}</span>
                  <span className="flex items-center gap-1"><Pin className="w-3 h-3" /> {event.location}</span>
                </CardDescription>
              </CardHeader>
              <CardContent className="py-2 text-sm">
                {event.description}
                <div className="mt-2 text-xs text-muted-foreground">
                  Organized by {event.organizer.username}
                </div>
              </CardContent>
            </Card>
          ))}
          {events?.length === 0 && <p className="text-center text-muted-foreground py-8">No upcoming events.</p>}
        </div>
      </ScrollArea>
    </div>
  );
}

function GuildView({ guildId, onBack }: { guildId: string, onBack: () => void }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [messageInput, setMessageInput] = useState("");
  const [announcementInput, setAnnouncementInput] = useState({ title: "", content: "" });
  const [isAnnouncementOpen, setIsAnnouncementOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Socket & Feature State
  const [socket, setSocket] = useState<Socket | null>(null);
  const [replyTo, setReplyTo] = useState<(GuildMessage & { sender: User }) | null>(null);
  const [editingMessage, setEditingMessage] = useState<GuildMessage | null>(null);
  const [typingUsers, setTypingUsers] = useState<Set<string>>(new Set());

  useEffect(() => {
    const newSocket = io();
    setSocket(newSocket);

    newSocket.emit('join_guild', guildId);

    newSocket.on('guild_message', () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/messages`] });
    });

    newSocket.on('guild_typing', ({ userId, isTyping }) => {
      setTypingUsers(prev => {
        const next = new Set(prev);
        if (isTyping) next.add(userId);
        else next.delete(userId);
        return next;
      });
    });

    return () => {
      newSocket.emit('leave_guild', guildId);
      newSocket.close();
    };
  }, [guildId]);

  // Handle typing indicator
  useEffect(() => {
    if (!socket) return;
    const timeout = setTimeout(() => {
      socket.emit('guild_typing', { guildId, isTyping: false });
    }, 1000);

    if (messageInput) {
      socket.emit('guild_typing', { guildId, isTyping: true });
    }

    return () => clearTimeout(timeout);
  }, [messageInput, guildId, socket]);

  const { data: guild } = useQuery<Guild>({
    queryKey: [`/api/guilds/${guildId}`],
  });

  const { data: members } = useQuery<(GuildMember & { user: User })[]>({
    queryKey: [`/api/guilds/${guildId}/members`],
  });

  const { data: announcements } = useQuery<(GuildAnnouncement & { author: User })[]>({
    queryKey: [`/api/guilds/${guildId}/announcements`],
  });

  const { data: messages } = useQuery<(GuildMessage & { sender: User, reactions: GuildMessageReaction[], replyTo?: GuildMessage & { sender: User } })[]>({
    queryKey: [`/api/guilds/${guildId}/messages`],
  });

  const currentUserMember = members?.find(m => m.userId === user?.id);
  const isHost = currentUserMember?.role === 'host';
  const isCoHost = currentUserMember?.role === 'co-host';
  const canManage = isHost || isCoHost;
  const canChat = guild?.isChatEnabled || canManage;

  const { data: requests } = useQuery<(GuildMember & { user: User })[]>({
    queryKey: [`/api/guilds/${guildId}/requests`],
    enabled: isHost && !!guild?.isPrivate,
  });

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const joinMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/guilds/${guildId}/join`);
      return res.json();
    },
    onSuccess: (data) => {
      if (data.status === 'pending') {
        toast({ title: "Request Sent", description: "Waiting for host approval." });
      } else {
        queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/members`] });
        toast({ title: "Joined Guild", description: "You are now a member!" });
      }
    },
  });

  const leaveMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("POST", `/api/guilds/${guildId}/leave`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/members`] });
      onBack();
      toast({ title: "Left Guild", description: "You have left the community." });
    },
  });

  const deleteGuildMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/guilds/${guildId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/guilds"] });
      queryClient.invalidateQueries({ queryKey: ["/api/user/guilds"] });
      onBack();
      toast({ title: "Guild Deleted", description: "The community has been dissolved." });
    },
  });

  const respondToRequestMutation = useMutation({
    mutationFn: async ({ userId, status }: { userId: string, status: 'accepted' | 'rejected' }) => {
      await apiRequest("POST", `/api/guilds/${guildId}/requests/${userId}/respond`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/requests`] });
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/members`] });
      toast({ title: "Request Updated" });
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: string, role: string }) => {
      await apiRequest("PATCH", `/api/guilds/${guildId}/members/${userId}/role`, { role });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/members`] });
      toast({ title: "Role Updated" });
    },
  });

  const kickMemberMutation = useMutation({
    mutationFn: async (userId: string) => {
      await apiRequest("DELETE", `/api/guilds/${guildId}/members/${userId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/members`] });
      toast({ title: "Member Removed" });
    },
  });

  const updateSettingsMutation = useMutation({
    mutationFn: async (isChatEnabled: boolean) => {
      await apiRequest("PATCH", `/api/guilds/${guildId}/settings`, { isChatEnabled });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}`] });
      toast({ title: "Settings Updated" });
    },
  });

  const postAnnouncementMutation = useMutation({
    mutationFn: async (data: { title: string, content: string }) => {
      await apiRequest("POST", `/api/guilds/${guildId}/announcements`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/announcements`] });
      setIsAnnouncementOpen(false);
      setAnnouncementInput({ title: "", content: "" });
      toast({ title: "Announcement Posted" });
    },
  });

  const deleteAnnouncementMutation = useMutation({
    mutationFn: async (announcementId: string) => {
      await apiRequest("DELETE", `/api/guilds/${guildId}/announcements/${announcementId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/announcements`] });
      toast({ title: "Announcement Deleted" });
    },
  });

  const togglePinAnnouncementMutation = useMutation({
    mutationFn: async ({ announcementId, isPinned }: { announcementId: string, isPinned: boolean }) => {
      await apiRequest("PATCH", `/api/guilds/${guildId}/announcements/${announcementId}/pin`, { isPinned });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/announcements`] });
      toast({ title: "Announcement Updated" });
    },
  });

  const uploadFileMutation = useMutation({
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
  });

  const sendMessageMutation = useMutation({
    mutationFn: async ({ content, attachmentUrl, replyToId }: { content: string, attachmentUrl?: string, replyToId?: string }) => {
      await apiRequest("POST", `/api/guilds/${guildId}/messages`, { content, attachmentUrl, replyToId });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/messages`] });
      setMessageInput("");
      setSelectedFile(null);
      setReplyTo(null);
    },
  });

  const editMessageMutation = useMutation({
    mutationFn: async ({ messageId, content }: { messageId: string, content: string }) => {
      await apiRequest("PATCH", `/api/guilds/${guildId}/messages/${messageId}`, { content });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/messages`] });
      setMessageInput("");
      setEditingMessage(null);
      toast({ title: "Message Updated" });
    },
  });

  const addReactionMutation = useMutation({
    mutationFn: async ({ messageId, emoji }: { messageId: string, emoji: string }) => {
      await apiRequest("POST", `/api/guilds/${guildId}/messages/${messageId}/reactions`, { emoji });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/messages`] });
    },
  });

  const deleteMessageMutation = useMutation({
    mutationFn: async (messageId: string) => {
      await apiRequest("DELETE", `/api/guilds/${guildId}/messages/${messageId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/messages`] });
      toast({ title: "Message Deleted" });
    },
  });

  const clearChatMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/guilds/${guildId}/messages`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/messages`] });
      toast({ title: "Chat Cleared" });
    },
  });

  const handleSend = async () => {
    if (!messageInput && !selectedFile) return;
    
    if (editingMessage) {
      editMessageMutation.mutate({
        messageId: editingMessage.id,
        content: messageInput
      });
      return;
    }

    let attachmentUrl;
    if (selectedFile) {
      try {
        attachmentUrl = await uploadFileMutation.mutateAsync(selectedFile);
      } catch (e) {
        toast({ title: "Upload failed", variant: "destructive" });
        return;
      }
    }
    
    sendMessageMutation.mutate({ 
      content: messageInput || (selectedFile ? "Sent an attachment" : ""), 
      attachmentUrl,
      replyToId: replyTo?.id
    });
  };

  if (!guild) return <Loader2 className="animate-spin" />;

  return (
    <div className="container mx-auto p-4 h-[calc(100vh-2rem)] flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between bg-card p-4 rounded-lg border shadow-sm">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={onBack}>&larr; Back</Button>
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              {guild.name}
              {guild.isPrivate && <Lock className="w-5 h-5 text-muted-foreground" />}
              <Badge variant="outline" className="ml-2 font-mono text-xs">ID: {guild.shareCode}</Badge>
              {!guild.isChatEnabled && <Badge variant="destructive" className="text-xs">Chat Paused</Badge>}
            </h1>
            <p className="text-muted-foreground text-sm">{guild.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {currentUserMember ? (
            <>
              {isHost && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive">
                      <Trash2 className="w-4 h-4 mr-2" /> Delete
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete the guild and remove all data.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={() => deleteGuildMutation.mutate()}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
              <Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => leaveMutation.mutate()}>
                <LogOut className="w-4 h-4 mr-2" /> Leave
              </Button>
            </>
          ) : (
            <Button onClick={() => joinMutation.mutate()}>
              {guild.isPrivate ? "Request to Join" : "Join Guild"}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 flex-1 overflow-hidden">
        {/* Main Content - Announcements & Chat */}
        <div className="lg:col-span-3 flex flex-col gap-4 h-full overflow-hidden">
          <Tabs defaultValue="chat" className="flex-1 flex flex-col overflow-hidden">
            <TabsList className="w-full justify-start">
              <TabsTrigger value="chat" className="flex items-center gap-2"><MessageSquare className="w-4 h-4" /> Chat</TabsTrigger>
              <TabsTrigger value="resources" className="flex items-center gap-2"><FileText className="w-4 h-4" /> Resources</TabsTrigger>
              <TabsTrigger value="events" className="flex items-center gap-2"><Calendar className="w-4 h-4" /> Events</TabsTrigger>
              <TabsTrigger value="polls" className="flex items-center gap-2"><BarChart2 className="w-4 h-4" /> Polls</TabsTrigger>
            </TabsList>
            
            <TabsContent value="chat" className="flex-1 flex flex-col gap-4 overflow-hidden mt-4">
              {/* Announcements Section */}
              <Card className="flex-shrink-0 max-h-[300px] flex flex-col">
                <CardHeader className="py-3 flex flex-row items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <ShieldAlert className="w-5 h-5 text-primary" /> Announcements
                  </CardTitle>
                  {canManage && (
                    <Dialog open={isAnnouncementOpen} onOpenChange={setIsAnnouncementOpen}>
                      <DialogTrigger asChild>
                        <Button size="sm" variant="outline">Post New</Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Post Announcement</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                          <div className="space-y-2">
                            <Label>Title</Label>
                            <Input 
                              value={announcementInput.title}
                              onChange={(e) => setAnnouncementInput({ ...announcementInput, title: e.target.value })}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Content</Label>
                            <Textarea 
                              value={announcementInput.content}
                              onChange={(e) => setAnnouncementInput({ ...announcementInput, content: e.target.value })}
                            />
                          </div>
                          <Button 
                            className="w-full" 
                            onClick={() => postAnnouncementMutation.mutate(announcementInput)}
                            disabled={postAnnouncementMutation.isPending || !announcementInput.title || !announcementInput.content}
                          >
                            Post
                          </Button>
                        </div>
                      </DialogContent>
                    </Dialog>
                  )}
                </CardHeader>
                <CardContent className="overflow-y-auto flex-1">
                  <div className="space-y-4">
                    {announcements?.map((announcement) => (
                      <div key={announcement.id} className={`bg-muted/30 p-3 rounded-lg border border-l-4 ${announcement.isPinned ? 'border-l-yellow-500 bg-yellow-500/5' : 'border-l-primary'}`}>
                        <div className="flex justify-between items-start mb-1">
                          <div className="flex items-center gap-2">
                            {announcement.isPinned && <Pin className="w-3 h-3 text-yellow-600 fill-yellow-600 rotate-45" />}
                            <h4 className="font-semibold">{announcement.title}</h4>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">{format(new Date(announcement.createdAt), "MMM d, h:mm a")}</span>
                            {canManage && (
                              <div className="flex gap-1 ml-2">
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-6 w-6" 
                                  onClick={() => togglePinAnnouncementMutation.mutate({ announcementId: announcement.id, isPinned: !announcement.isPinned })}
                                  title={announcement.isPinned ? "Unpin" : "Pin"}
                                >
                                  <Pin className={`w-3 h-3 ${announcement.isPinned ? 'fill-current' : ''}`} />
                                </Button>
                                <Button 
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-6 w-6 text-destructive" 
                                  onClick={() => deleteAnnouncementMutation.mutate(announcement.id)}
                                  title="Delete"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                        <p className="text-sm whitespace-pre-wrap">{announcement.content}</p>
                        <div className="mt-2 text-xs text-muted-foreground font-medium">
                          Posted by {announcement.author.username}
                        </div>
                      </div>
                    ))}
                    {announcements?.length === 0 && <p className="text-sm text-muted-foreground text-center py-4">No announcements yet.</p>}
                  </div>
                </CardContent>
              </Card>

              {/* Chat Section */}
              <Card className="flex-1 flex flex-col overflow-hidden">
                <CardHeader className="py-3 border-b flex flex-row items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <MessageSquare className="w-5 h-5" /> Community Chat
                  </CardTitle>
                  {canManage && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive hover:bg-destructive/10">
                          <Trash2 className="w-4 h-4 mr-2" /> Clear Chat
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Clear Chat History?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently delete all messages in this channel. This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => clearChatMutation.mutate()} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                            Clear All
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
                  {messages?.map((msg) => (
                    <div key={msg.id} className={`flex gap-3 group ${msg.senderId === user?.id ? 'flex-row-reverse' : ''}`}>
                      <Avatar className="w-8 h-8">
                        <AvatarImage src={msg.sender.avatar || undefined} />
                        <AvatarFallback>{msg.sender.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div className={`flex flex-col ${msg.senderId === user?.id ? 'items-end' : 'items-start'} max-w-[80%]`}>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-xs font-medium text-muted-foreground">{msg.sender.username}</span>
                          <span className="text-[10px] text-muted-foreground">{format(new Date(msg.createdAt), "h:mm a")}</span>
                        </div>
                        <div className={`p-3 rounded-lg text-sm ${msg.senderId === user?.id ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}>
                          {msg.replyTo && (
                            <div className="mb-2 p-2 rounded bg-black/10 text-xs border-l-2 border-primary/50">
                              <div className="font-medium opacity-70">{msg.replyTo.sender.username}</div>
                              <div className="truncate opacity-70">{msg.replyTo.content}</div>
                            </div>
                          )}
                          {msg.attachmentUrl && (
                            <div className="mb-2">
                              <a href={msg.attachmentUrl} target="_blank" rel="noopener noreferrer" className="underline flex items-center gap-1">
                                <Paperclip className="w-3 h-3" /> Attachment
                              </a>
                              {msg.attachmentUrl.match(/\.(jpg|jpeg|png|gif)$/i) && (
                                <img src={msg.attachmentUrl} alt="Attachment" className="mt-2 rounded-md max-w-[200px] max-h-[200px] object-cover" />
                              )}
                            </div>
                          )}
                          {msg.content}
                          {msg.updatedAt && msg.updatedAt !== msg.createdAt && (
                            <span className="text-[10px] opacity-50 ml-2">(edited)</span>
                          )}
                        </div>
                        <div className={`flex items-center gap-1 mt-1 ${msg.senderId === user?.id ? 'flex-row-reverse' : 'flex-row'}`}>
                          {msg.reactions && msg.reactions.length > 0 && (
                            <div className="flex gap-1">
                              {Array.from(new Set(msg.reactions.map(r => r.emoji))).map(emoji => {
                                const count = msg.reactions.filter(r => r.emoji === emoji).length;
                                const hasReacted = msg.reactions.some(r => r.emoji === emoji && r.userId === user?.id);
                                return (
                                  <Button
                                    key={emoji}
                                    variant="ghost"
                                    size="sm"
                                    className={`h-5 px-1.5 text-xs rounded-full border ${hasReacted ? 'bg-primary/10 border-primary/20' : 'bg-background border-border'}`}
                                    onClick={() => addReactionMutation.mutate({ messageId: msg.id, emoji })}
                                  >
                                    {emoji} {count}
                                  </Button>
                                );
                              })}
                            </div>
                          )}
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-5 w-5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity">
                                <Smile className="w-3 h-3 text-muted-foreground" />
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-1" align={msg.senderId === user?.id ? "end" : "start"}>
                              <div className="flex gap-1">
                                {["👍", "❤️", "😂", "😮", "😢", "😡"].map(emoji => (
                                  <Button
                                    key={emoji}
                                    variant="ghost"
                                    size="sm"
                                    className="h-8 w-8 p-0"
                                    onClick={() => addReactionMutation.mutate({ messageId: msg.id, emoji })}
                                  >
                                    {emoji}
                                  </Button>
                                ))}
                              </div>
                            </PopoverContent>
                          </Popover>

                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-5 w-5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => {
                              setReplyTo(msg);
                              setEditingMessage(null);
                              fileInputRef.current?.focus();
                            }}
                            title="Reply"
                          >
                            <Reply className="w-3 h-3 text-muted-foreground" />
                          </Button>

                          {msg.senderId === user?.id && (
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-5 w-5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={() => {
                                setEditingMessage(msg);
                                setReplyTo(null);
                                setMessageInput(msg.content);
                                fileInputRef.current?.focus();
                              }}
                              title="Edit"
                            >
                              <Edit2 className="w-3 h-3 text-muted-foreground" />
                            </Button>
                          )}

                          {(canManage || msg.senderId === user?.id) && (
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-5 w-5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => deleteMessageMutation.mutate(msg.id)}
                              title="Delete Message"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </CardContent>
                <div className="p-4 border-t bg-background">
                  {currentUserMember ? (
                    canChat ? (
                      <div className="flex flex-col gap-2">
                        {typingUsers.size > 0 && (
                          <div className="text-xs text-muted-foreground animate-pulse">
                            {Array.from(typingUsers).length} person(s) typing...
                          </div>
                        )}

                        {replyTo && (
                          <div className="flex items-center justify-between bg-muted/50 p-2 rounded text-xs border-l-2 border-primary">
                            <div className="flex flex-col gap-1">
                              <span className="font-medium">Replying to {replyTo.sender.username}</span>
                              <span className="truncate opacity-70 max-w-[300px]">{replyTo.content}</span>
                            </div>
                            <Button variant="ghost" size="icon" className="h-4 w-4" onClick={() => setReplyTo(null)}>
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        )}

                        {editingMessage && (
                          <div className="flex items-center justify-between bg-muted/50 p-2 rounded text-xs border-l-2 border-yellow-500">
                            <div className="flex flex-col gap-1">
                              <span className="font-medium text-yellow-600">Editing Message</span>
                              <span className="truncate opacity-70 max-w-[300px]">{editingMessage.content}</span>
                            </div>
                            <Button variant="ghost" size="icon" className="h-4 w-4" onClick={() => {
                              setEditingMessage(null);
                              setMessageInput("");
                            }}>
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        )}

                        {selectedFile && (
                          <div className="flex items-center gap-2 text-xs bg-muted p-2 rounded">
                            <Paperclip className="w-3 h-3" />
                            <span className="truncate max-w-[200px]">{selectedFile.name}</span>
                            <Button variant="ghost" size="icon" className="h-4 w-4" onClick={() => setSelectedFile(null)}>
                              <X className="w-3 h-3" />
                            </Button>
                          </div>
                        )}
                        <div className="flex gap-2">
                          <input 
                            type="file" 
                            ref={fileInputRef} 
                            className="hidden" 
                            onChange={(e) => e.target.files?.[0] && setSelectedFile(e.target.files[0])}
                          />
                          <Button variant="outline" size="icon" onClick={() => fileInputRef.current?.click()}>
                            <Paperclip className="w-4 h-4" />
                          </Button>
                          <Input 
                            placeholder={editingMessage ? "Edit your message..." : "Type a message..."}
                            value={messageInput}
                            onChange={(e) => setMessageInput(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                          />
                          <Button size="icon" onClick={handleSend} disabled={sendMessageMutation.isPending || uploadFileMutation.isPending || editMessageMutation.isPending}>
                            {editingMessage ? <Check className="w-4 h-4" /> : <Send className="w-4 h-4" />}
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center text-sm text-muted-foreground bg-muted/50 p-2 rounded">
                        Chat has been disabled by the host.
                      </div>
                    )
                  ) : (
                    <div className="text-center text-sm text-muted-foreground bg-muted/50 p-2 rounded">
                      Join the guild to participate in chat.
                    </div>
                  )}
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="resources" className="flex-1 overflow-hidden mt-4">
              <ResourcesTab guildId={guildId} canManage={canManage} />
            </TabsContent>

            <TabsContent value="events" className="flex-1 overflow-hidden mt-4">
              <EventsTab guildId={guildId} canManage={canManage} />
            </TabsContent>

            <TabsContent value="polls" className="flex-1 overflow-hidden mt-4">
              <PollsTab guildId={guildId} isHost={isHost} isCoHost={isCoHost || false} />
            </TabsContent>
          </Tabs>
        </div>

        {/* Sidebar - Members & Settings */}
        <div className="flex flex-col gap-4 h-full overflow-hidden">
          {isHost && guild.isPrivate && requests && requests.length > 0 && (
            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Users className="w-4 h-4" /> Join Requests ({requests.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="py-3">
                <div className="space-y-3">
                  {requests.map((req) => (
                    <div key={req.userId} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Avatar className="w-6 h-6">
                          <AvatarImage src={req.user.avatar || undefined} />
                          <AvatarFallback>{req.user.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <span className="text-sm font-medium">{req.user.username}</span>
                      </div>
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-green-500" onClick={() => respondToRequestMutation.mutate({ userId: req.userId, status: 'accepted' })}>
                          <Check className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-500" onClick={() => respondToRequestMutation.mutate({ userId: req.userId, status: 'rejected' })}>
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {isHost && (
            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Settings className="w-4 h-4" /> Guild Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="py-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-sm">Enable Chat</Label>
                    <p className="text-xs text-muted-foreground">Allow members to send messages</p>
                  </div>
                  <Switch 
                    checked={guild.isChatEnabled ?? false}
                    onCheckedChange={(checked) => updateSettingsMutation.mutate(checked)}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="flex-1 flex flex-col overflow-hidden">
            <CardHeader className="py-3 border-b">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Users className="w-4 h-4" /> Members ({members?.length || 0})
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1 overflow-y-auto p-0">
              <ScrollArea className="h-full">
                <div className="p-4 space-y-4">
                  {members?.map((member) => (
                    <div key={member.userId} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Avatar className="w-8 h-8">
                          <AvatarImage src={member.user.avatar || undefined} />
                          <AvatarFallback>{member.user.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="text-sm font-medium leading-none">{member.user.username}</p>
                          <p className="text-xs text-muted-foreground capitalize">{member.role}</p>
                        </div>
                      </div>
                      {isHost && member.userId !== user?.id && (
                        <div className="flex gap-1">
                          {member.role === 'member' && (
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0" title="Promote to Co-Host" onClick={() => updateRoleMutation.mutate({ userId: member.userId, role: 'co-host' })}>
                              <Shield className="w-3 h-3" />
                            </Button>
                          )}
                          {member.role === 'co-host' && (
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0" title="Demote to Member" onClick={() => updateRoleMutation.mutate({ userId: member.userId, role: 'member' })}>
                              <Shield className="w-3 h-3 text-muted-foreground" />
                            </Button>
                          )}
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-destructive hover:text-destructive" title="Kick Member">
                                <LogOut className="w-3 h-3" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Kick Member?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to remove {member.user.username} from the guild?
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={() => kickMemberMutation.mutate(member.userId)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                  Kick
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
