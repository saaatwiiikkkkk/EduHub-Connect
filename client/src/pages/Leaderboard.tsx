import { useQuery } from "@tanstack/react-query";
import { User } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Trophy, Medal, Award, Star } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function Leaderboard() {
  const { data: users, isLoading } = useQuery<User[]>({
    queryKey: ["/api/leaderboard"],
  });

  const getRankIcon = (index: number) => {
    switch (index) {
      case 0:
        return <Trophy className="h-6 w-6 text-yellow-500" />;
      case 1:
        return <Medal className="h-6 w-6 text-gray-400" />;
      case 2:
        return <Medal className="h-6 w-6 text-amber-600" />;
      default:
        return <span className="text-lg font-bold text-muted-foreground w-6 text-center">{index + 1}</span>;
    }
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-bold flex items-center justify-center gap-3 mb-2">
          <Trophy className="h-8 w-8 text-primary" />
          Leaderboard
        </h1>
        <p className="text-muted-foreground">Top learners and contributors in the community</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Top Performers</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-4 p-6">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <Skeleton className="h-10 w-10 rounded-full" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-[200px]" />
                    <Skeleton className="h-4 w-[100px]" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y">
              {users?.map((user, index) => (
                <div
                  key={user.id}
                  className={`flex items-center gap-4 p-4 hover:bg-muted/50 transition-colors ${
                    index < 3 ? "bg-primary/5" : ""
                  }`}
                >
                  <div className="flex items-center justify-center w-8">
                    {getRankIcon(index)}
                  </div>
                  
                  <Avatar className="h-10 w-10 border-2 border-background">
                    <AvatarImage src={user.avatar || undefined} />
                    <AvatarFallback>{user.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold truncate">{user.name || user.username}</h3>
                      {index === 0 && <Badge variant="secondary" className="text-xs bg-yellow-500/10 text-yellow-600 hover:bg-yellow-500/20 border-yellow-500/20">Champion</Badge>}
                    </div>
                    <p className="text-sm text-muted-foreground truncate">@{user.username}</p>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <div className="font-bold text-lg text-primary">{user.points}</div>
                      <div className="text-xs text-muted-foreground">Points</div>
                    </div>
                    
                    {!!user.badges && Array.isArray(user.badges) && (user.badges as any[]).length > 0 && (
                      <div className="hidden sm:flex gap-1">
                        {/* Assuming badges is an array of strings or objects. For now just showing count or icons */}
                        <Badge variant="outline" className="gap-1">
                          <Award className="h-3 w-3" />
                          {(user.badges as any[]).length}
                        </Badge>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              
              {users?.length === 0 && (
                <div className="p-8 text-center text-muted-foreground">
                  No users found on the leaderboard yet.
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
