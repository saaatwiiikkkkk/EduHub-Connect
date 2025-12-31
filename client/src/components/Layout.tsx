import { Link, useLocation } from "wouter";
import { LayoutDashboard, Code2, User as UserIcon, Settings, LogOut, Bell, Search, Menu, Users, ArrowRightLeft, MessageSquare, Trash2, X, BookOpen, Building2, Trophy } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useState } from "react";
import logo from "@assets/generated_images/eduhub_connect_logo.png";
import defaultAvatar from "@assets/generated_images/3d_student_avatar.png";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Notification, User, Project } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const { user, logoutMutation } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const { data: userResults } = useQuery<User[]>({
    queryKey: ["/api/users/search", searchQuery],
    queryFn: async () => {
      if (!searchQuery) return [];
      const res = await fetch(`/api/users/search?q=${encodeURIComponent(searchQuery)}`);
      if (!res.ok) throw new Error("Failed to search users");
      return res.json();
    },
    enabled: searchQuery.length > 0
  });

  const { data: projectResults } = useQuery<Project[]>({
    queryKey: ["/api/projects/search", searchQuery],
    queryFn: async () => {
      if (!searchQuery) return [];
      const res = await fetch(`/api/projects/search?q=${encodeURIComponent(searchQuery)}`);
      if (!res.ok) throw new Error("Failed to search projects");
      return res.json();
    },
    enabled: searchQuery.length > 0
  });

  const { data: suggestedUsers } = useQuery<User[]>({
    queryKey: ["/api/users/suggested"],
    queryFn: async () => {
      const res = await fetch("/api/users/suggested");
      if (!res.ok) throw new Error("Failed to fetch suggested users");
      return res.json();
    },
    enabled: isSearchOpen && searchQuery.length === 0
  });

  const { data: notifications } = useQuery<Notification[]>({
    queryKey: ["/api/notifications"],
    queryFn: async () => {
      const res = await fetch("/api/notifications");
      if (!res.ok) throw new Error("Failed to fetch notifications");
      return res.json();
    },
    refetchInterval: 10000, // Poll every 10 seconds
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("PATCH", `/api/notifications/${id}/read`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    },
  });

  const respondToCollaborationMutation = useMutation({
    mutationFn: async ({ projectId, status }: { projectId: string, status: 'accepted' | 'rejected' }) => {
      await apiRequest("POST", `/api/projects/${projectId}/collaborators/respond`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects/collaborated"] });
      queryClient.invalidateQueries({ queryKey: ["/api/projects/invitations"] });
      toast({ title: "Response sent" });
    }
  });

  const respondToCloneRequestMutation = useMutation({
    mutationFn: async ({ requestId, status }: { requestId: string, status: 'accepted' | 'rejected' }) => {
      await apiRequest("POST", `/api/clone-requests/${requestId}/respond`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      toast({ title: "Response sent" });
    }
  });

  const deleteNotificationMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/notifications/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
    },
  });

  const clearAllNotificationsMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/notifications");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notifications"] });
      toast({ title: "Notifications cleared" });
    },
  });

  const unreadCount = notifications?.filter(n => !n.read).length || 0;

  const NavContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-6 flex items-center gap-3">
        <img src={logo} alt="EduHub" className="w-10 h-10 rounded-lg shadow-lg shadow-primary/20" />
        <span className="font-display font-bold text-xl tracking-tight bg-gradient-to-r from-white to-white/70 bg-clip-text text-transparent">EduHub</span>
      </div>
      
      <div className="px-4 py-2">
        <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 px-2">Menu</div>
        <nav className="space-y-1">
          <Link href="/dashboard">
            <Button variant="ghost" className={`w-full justify-start gap-3 ${location === '/dashboard' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}`}>
              <LayoutDashboard size={18} />
              Dashboard
            </Button>
          </Link>
          <Link href="/code-hub">
            <Button variant="ghost" className={`w-full justify-start gap-3 ${location === '/code-hub' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}`}>
              <Code2 size={18} />
              CodeHub
            </Button>
          </Link>
          <Link href="/resources">
            <Button variant="ghost" className={`w-full justify-start gap-3 ${location === '/resources' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}`}>
              <BookOpen size={18} />
              Resources
            </Button>
          </Link>
          <Link href="/leaderboard">
            <Button variant="ghost" className={`w-full justify-start gap-3 ${location === '/leaderboard' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}`}>
              <Trophy size={18} />
              Leaderboard
            </Button>
          </Link>
          <Link href="/network">
            <Button variant="ghost" className={`w-full justify-start gap-3 ${location === '/network' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}`}>
              <Users size={18} />
              Network
            </Button>
          </Link>
          <Link href="/community">
            <Button variant="ghost" className={`w-full justify-start gap-3 ${location === '/community' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}`}>
              <Building2 size={18} />
              Community
            </Button>
          </Link>
          <Link href="/messages">
            <Button variant="ghost" className={`w-full justify-start gap-3 ${location === '/messages' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}`}>
              <MessageSquare size={18} />
              Messages
            </Button>
          </Link>
          <Link href="/profile">
            <Button variant="ghost" className={`w-full justify-start gap-3 ${location === '/profile' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}`}>
              <UserIcon size={18} />
              Profile
            </Button>
          </Link>
          <Link href="/settings">
            <Button variant="ghost" className={`w-full justify-start gap-3 ${location === '/settings' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}`}>
              <Settings size={18} />
              Settings
            </Button>
          </Link>
        </nav>
      </div>

      <div className="mt-auto p-4 border-t border-white/5 space-y-2">
        <Button 
          variant="ghost" 
          className="w-full justify-start gap-3 text-muted-foreground hover:text-primary hover:bg-primary/10"
          onClick={() => logoutMutation.mutate()}
        >
          <ArrowRightLeft size={18} />
          Switch Account
        </Button>
        <Button 
          variant="ghost" 
          className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
          onClick={() => logoutMutation.mutate()}
        >
          <LogOut size={18} />
          Sign Out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-transparent">
      {/* Desktop Sidebar */}
      <aside className="hidden md:block w-64 glass-sidebar fixed h-full z-50">
        <NavContent />
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 flex flex-col min-h-screen">
        <header className="h-16 glass-panel sticky top-0 z-40 px-6 flex items-center justify-between border-b-0 border-white/5 mx-4 mt-4 rounded-xl">
          <div className="flex items-center gap-4 md:hidden">
            <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon">
                  <Menu size={20} />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 glass-sidebar p-0 border-r-0">
                <NavContent />
              </SheetContent>
            </Sheet>
          </div>

          <div className="flex-1 max-w-md hidden md:block">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground h-4 w-4" />
              <Input 
                placeholder="Search projects, peers, or resources..." 
                className="pl-10 bg-black/20 border-white/10 focus-visible:ring-primary/50 text-sm"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearchOpen(true);
                }}
                onFocus={() => {
                  setIsSearchOpen(true);
                }}
                onBlur={() => setTimeout(() => setIsSearchOpen(false), 200)}
              />
              
              {isSearchOpen && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-background/95 backdrop-blur-xl border border-white/10 rounded-md shadow-lg z-50 max-h-96 overflow-y-auto p-2">
                  {searchQuery.length > 0 ? (
                    <>
                      {/* Projects Section */}
                      {projectResults && projectResults.length > 0 && (
                        <div className="mb-4">
                          <h3 className="text-xs font-semibold text-muted-foreground mb-2 px-2">Projects</h3>
                          {projectResults.map(project => (
                            <Link key={project.id} href={`/profile/${project.userId}?highlight=${project.id}`}>
                              <div className="flex items-center gap-3 p-2 hover:bg-white/5 rounded-md cursor-pointer transition-colors">
                                <Code2 className="h-4 w-4 text-primary" />
                                <div>
                                  <p className="text-sm font-medium">{project.name}</p>
                                  {project.description && <p className="text-xs text-muted-foreground line-clamp-1">{project.description}</p>}
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}

                      {/* Users Section */}
                      {userResults && userResults.length > 0 && (
                        <div>
                          <h3 className="text-xs font-semibold text-muted-foreground mb-2 px-2">Peers</h3>
                          {userResults.map(u => (
                            <Link key={u.id} href={`/profile/${u.id}`}>
                              <div className="flex items-center gap-3 p-2 hover:bg-white/5 rounded-md cursor-pointer transition-colors">
                                <Avatar className="h-6 w-6">
                                  <AvatarImage src={u.avatar || undefined} />
                                  <AvatarFallback>{u.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                                </Avatar>
                                <div>
                                  <p className="text-sm font-medium">{u.name || u.username}</p>
                                  <p className="text-xs text-muted-foreground">@{u.username}</p>
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}

                      {(!projectResults?.length && !userResults?.length) && (
                        <div className="p-4 text-center text-sm text-muted-foreground">
                          No results found.
                        </div>
                      )}
                    </>
                  ) : (
                    <div>
                      <h3 className="text-xs font-semibold text-muted-foreground mb-2 px-2">Suggested for you</h3>
                      {suggestedUsers && suggestedUsers.length > 0 ? (
                        suggestedUsers.map(u => (
                          <Link key={u.id} href={`/profile/${u.id}`}>
                            <div className="flex items-center gap-3 p-2 hover:bg-white/5 rounded-md cursor-pointer transition-colors">
                              <Avatar className="h-6 w-6">
                                <AvatarImage src={u.avatar || undefined} />
                                <AvatarFallback>{u.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="text-sm font-medium">{u.name || u.username}</p>
                                <p className="text-xs text-muted-foreground">@{u.username}</p>
                                <p className="text-[10px] text-muted-foreground">Suggested based on popularity</p>
                              </div>
                            </div>
                          </Link>
                        ))
                      ) : (
                        <div className="p-4 text-center text-sm text-muted-foreground">
                          No suggestions available.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground">
                  <Bell size={20} />
                  {unreadCount > 0 && (
                    <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full animate-pulse"></span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80 p-0 bg-black/90 border-white/10 backdrop-blur-xl" align="end">
                <div className="p-4 border-b border-white/10 flex items-center justify-between">
                  <h4 className="font-semibold">Notifications</h4>
                  {notifications && notifications.length > 0 && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="h-auto p-0 text-xs text-muted-foreground hover:text-destructive"
                      onClick={() => clearAllNotificationsMutation.mutate()}
                    >
                      Clear all
                    </Button>
                  )}
                </div>
                <ScrollArea className="h-[300px]">
                  {notifications?.length === 0 ? (
                    <div className="p-4 text-center text-muted-foreground text-sm">
                      No notifications yet
                    </div>
                  ) : (
                    <div className="divide-y divide-white/5">
                      {notifications?.map((notification) => (
                        <div 
                          key={notification.id} 
                          className={`p-4 hover:bg-white/5 transition-colors cursor-pointer relative group ${!notification.read ? 'bg-primary/5' : ''}`}
                          onClick={() => {
                            if (!notification.read) {
                              markAsReadMutation.mutate(notification.id);
                            }
                            
                            if (notification.type === 'follow') {
                              setLocation('/network');
                            } else if (['post', 'like', 'comment'].includes(notification.type)) {
                              setLocation('/dashboard');
                            }
                          }}
                        >
                          <div className="pr-6">
                            <p className="text-sm">{notification.message}</p>
                            <span className="text-xs text-muted-foreground mt-1 block">
                              {new Date(notification.createdAt).toLocaleDateString()}
                            </span>
                          </div>

                          <Button
                            variant="ghost"
                            size="icon"
                            className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteNotificationMutation.mutate(notification.id);
                            }}
                          >
                            <X size={14} />
                          </Button>

                          {notification.type === 'collaboration_request' && notification.relatedId && (
                            <div className="flex gap-2 mt-2">
                                <Button size="sm" className="h-7 text-xs" onClick={(e) => {
                                    e.stopPropagation();
                                    respondToCollaborationMutation.mutate({ projectId: notification.relatedId!, status: 'accepted' });
                                    markAsReadMutation.mutate(notification.id);
                                    setLocation(`/code-hub?project=${notification.relatedId}`);
                                }}>Accept</Button>
                                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={(e) => {
                                    e.stopPropagation();
                                    respondToCollaborationMutation.mutate({ projectId: notification.relatedId!, status: 'rejected' });
                                    markAsReadMutation.mutate(notification.id);
                                }}>Decline</Button>
                            </div>
                          )}
                          {notification.type === 'clone_request' && notification.relatedId && (
                            <div className="flex gap-2 mt-2">
                                <Button size="sm" className="h-7 text-xs" onClick={(e) => {
                                    e.stopPropagation();
                                    respondToCloneRequestMutation.mutate({ requestId: notification.relatedId!, status: 'accepted' });
                                    markAsReadMutation.mutate(notification.id);
                                }}>Accept</Button>
                                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={(e) => {
                                    e.stopPropagation();
                                    respondToCloneRequestMutation.mutate({ requestId: notification.relatedId!, status: 'rejected' });
                                    markAsReadMutation.mutate(notification.id);
                                }}>Decline</Button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </PopoverContent>
            </Popover>
            <div className="h-8 w-[1px] bg-white/10 mx-1"></div>
            <Link href="/profile">
              <div className="flex items-center gap-3 cursor-pointer group">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-medium leading-none group-hover:text-primary transition-colors">{user?.username}</p>
                  <p className="text-xs text-muted-foreground">{user?.role || "Student"}</p>
                </div>
                <Avatar className="h-9 w-9 border border-white/10 ring-2 ring-transparent group-hover:ring-primary/20 transition-all">
                  <AvatarImage src={user?.avatar || defaultAvatar} />
                  <AvatarFallback>{user?.username?.substring(0, 2).toUpperCase()}</AvatarFallback>
                </Avatar>
              </div>
            </Link>
          </div>
        </header>

        <div className="p-4 md:p-6 flex-1 overflow-x-hidden">
          {children}
        </div>
      </main>
    </div>
  );
}
