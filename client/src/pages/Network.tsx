import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Search, UserPlus, UserMinus, Users } from "lucide-react";
import { User } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function Network() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");

  const { data: searchResults } = useQuery<User[]>({
    queryKey: ["/api/users/search", searchQuery],
    queryFn: async () => {
      if (!searchQuery) return [];
      const res = await fetch(`/api/users/search?q=${encodeURIComponent(searchQuery)}`);
      if (!res.ok) throw new Error("Failed to search users");
      return res.json();
    },
    enabled: searchQuery.length > 0,
  });

  const { data: following } = useQuery<User[]>({
    queryKey: ["/api/users", currentUser?.id, "following"],
    queryFn: async () => {
      if (!currentUser) return [];
      const res = await fetch(`/api/users/${currentUser.id}/following`);
      if (!res.ok) throw new Error("Failed to fetch following");
      return res.json();
    },
    enabled: !!currentUser,
  });

  const { data: followers } = useQuery<User[]>({
    queryKey: ["/api/users", currentUser?.id, "followers"],
    queryFn: async () => {
      if (!currentUser) return [];
      const res = await fetch(`/api/users/${currentUser.id}/followers`);
      if (!res.ok) throw new Error("Failed to fetch followers");
      return res.json();
    },
    enabled: !!currentUser,
  });

  const followMutation = useMutation({
    mutationFn: async (userId: string) => {
      await apiRequest("POST", `/api/users/${userId}/follow`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", currentUser?.id, "following"] });
      toast({ title: "Followed", description: "You are now following this user." });
    },
  });

  const unfollowMutation = useMutation({
    mutationFn: async (userId: string) => {
      await apiRequest("POST", `/api/users/${userId}/unfollow`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users", currentUser?.id, "following"] });
      toast({ title: "Unfollowed", description: "You have unfollowed this user." });
    },
  });

  const isFollowing = (userId: string) => {
    return following?.some(u => u.id === userId);
  };

  const UserCard = ({ user }: { user: User }) => (
    <div className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5 hover:border-primary/30 transition-colors">
      <div className="flex items-center gap-4">
        <Avatar>
          <AvatarImage src={user.avatar || undefined} />
          <AvatarFallback>{user.username.substring(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <h4 className="font-bold">{user.name || user.username}</h4>
          <p className="text-sm text-muted-foreground">@{user.username}</p>
        </div>
      </div>
      {currentUser?.id !== user.id && (
        <Button
          variant={isFollowing(user.id) ? "secondary" : "default"}
          size="sm"
          onClick={() => {
            if (isFollowing(user.id)) {
              unfollowMutation.mutate(user.id);
            } else {
              followMutation.mutate(user.id);
            }
          }}
          disabled={followMutation.isPending || unfollowMutation.isPending}
        >
          {isFollowing(user.id) ? <UserMinus size={16} className="mr-2" /> : <UserPlus size={16} className="mr-2" />}
          {isFollowing(user.id) ? "Unfollow" : "Follow"}
        </Button>
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="glass-panel rounded-2xl p-8">
        <h1 className="text-3xl font-display font-bold mb-2">Network</h1>
        <p className="text-muted-foreground mb-6">Find friends and connect with other students.</p>
        
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={20} />
          <Input 
            className="pl-10 bg-black/20 border-white/10 h-12 text-lg" 
            placeholder="Search for students..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {searchQuery && (
        <Card className="glass-card border-0">
          <CardHeader>
            <CardTitle>Search Results</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {searchResults?.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">No users found.</p>
            ) : (
              searchResults?.map(user => <UserCard key={user.id} user={user} />)
            )}
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="following" className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-black/20">
          <TabsTrigger value="following">Following ({following?.length || 0})</TabsTrigger>
          <TabsTrigger value="followers">Followers ({followers?.length || 0})</TabsTrigger>
        </TabsList>
        <TabsContent value="following" className="mt-4">
          <Card className="glass-card border-0">
            <CardContent className="pt-6 space-y-4">
              {following?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p>You are not following anyone yet.</p>
                </div>
              ) : (
                following?.map(user => <UserCard key={user.id} user={user} />)
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="followers" className="mt-4">
          <Card className="glass-card border-0">
            <CardContent className="pt-6 space-y-4">
              {followers?.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Users className="w-12 h-12 mx-auto mb-3 opacity-20" />
                  <p>No followers yet.</p>
                </div>
              ) : (
                followers?.map(user => <UserCard key={user.id} user={user} />)
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
