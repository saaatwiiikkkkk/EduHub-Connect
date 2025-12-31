import { useQuery, useMutation } from "@tanstack/react-query";
import { GuildPoll, GuildPollVote, InsertGuildPoll } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Trash2, BarChart2, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/hooks/use-auth";

interface PollsTabProps {
  guildId: string;
  isHost: boolean;
  isCoHost: boolean;
}

export function PollsTab({ guildId, isHost, isCoHost }: PollsTabProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newPoll, setNewPoll] = useState<{ question: string; options: string[]; expiresAt: string }>({
    question: "",
    options: ["", ""],
    expiresAt: "",
  });

  const { data: polls, isLoading } = useQuery<(GuildPoll & { votes: GuildPollVote[] })[]>({
    queryKey: [`/api/guilds/${guildId}/polls`],
  });

  const createPollMutation = useMutation({
    mutationFn: async (data: InsertGuildPoll) => {
      const res = await apiRequest("POST", `/api/guilds/${guildId}/polls`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/polls`] });
      setIsCreateOpen(false);
      setNewPoll({ question: "", options: ["", ""], expiresAt: "" });
      toast({ title: "Poll Created", description: "Members can now vote." });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const voteMutation = useMutation({
    mutationFn: async ({ pollId, optionIndex }: { pollId: string, optionIndex: number }) => {
      const res = await apiRequest("POST", `/api/guilds/${guildId}/polls/${pollId}/vote`, { optionIndex });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/polls`] });
      toast({ title: "Vote Recorded" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const deletePollMutation = useMutation({
    mutationFn: async (pollId: string) => {
      await apiRequest("DELETE", `/api/guilds/${guildId}/polls/${pollId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/guilds/${guildId}/polls`] });
      toast({ title: "Poll Deleted" });
    },
  });

  const handleAddOption = () => {
    setNewPoll({ ...newPoll, options: [...newPoll.options, ""] });
  };

  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...newPoll.options];
    newOptions[index] = value;
    setNewPoll({ ...newPoll, options: newOptions });
  };

  const handleRemoveOption = (index: number) => {
    const newOptions = newPoll.options.filter((_, i) => i !== index);
    setNewPoll({ ...newPoll, options: newOptions });
  };

  const handleSubmit = () => {
    if (!newPoll.question || newPoll.options.some(o => !o) || newPoll.options.length < 2) {
      toast({ title: "Invalid Poll", description: "Please provide a question and at least 2 options.", variant: "destructive" });
      return;
    }

    createPollMutation.mutate({
      question: newPoll.question,
      options: newPoll.options,
      expiresAt: newPoll.expiresAt ? new Date(newPoll.expiresAt) : undefined,
    });
  };

  if (isLoading) {
    return <div className="flex justify-center p-8"><Loader2 className="animate-spin w-8 h-8" /></div>;
  }

  return (
    <div className="space-y-4 h-full flex flex-col">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <BarChart2 className="w-5 h-5" /> Community Polls
        </h3>
        {(isHost || isCoHost) && (
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="gap-2">
                <Plus className="w-4 h-4" /> Create Poll
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Poll</DialogTitle>
                <DialogDescription>Ask the community for their opinion.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Question</Label>
                  <Input 
                    value={newPoll.question}
                    onChange={(e) => setNewPoll({ ...newPoll, question: e.target.value })}
                    placeholder="What should we build next?"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Options</Label>
                  {newPoll.options.map((option, index) => (
                    <div key={index} className="flex gap-2">
                      <Input 
                        value={option}
                        onChange={(e) => handleOptionChange(index, e.target.value)}
                        placeholder={`Option ${index + 1}`}
                      />
                      {newPoll.options.length > 2 && (
                        <Button variant="ghost" size="icon" onClick={() => handleRemoveOption(index)}>
                          <Trash2 className="w-4 h-4 text-muted-foreground" />
                        </Button>
                      )}
                    </div>
                  ))}
                  <Button type="button" variant="outline" size="sm" onClick={handleAddOption} className="w-full">
                    <Plus className="w-4 h-4 mr-2" /> Add Option
                  </Button>
                </div>
                <div className="space-y-2">
                  <Label>Expires At (Optional)</Label>
                  <Input 
                    type="datetime-local"
                    value={newPoll.expiresAt}
                    onChange={(e) => setNewPoll({ ...newPoll, expiresAt: e.target.value })}
                  />
                </div>
                <Button onClick={handleSubmit} className="w-full" disabled={createPollMutation.isPending}>
                  {createPollMutation.isPending ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : null}
                  Create Poll
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <ScrollArea className="flex-1 pr-4">
        <div className="space-y-4">
          {polls?.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              No polls active at the moment.
            </div>
          ) : (
            polls?.map((poll) => {
              const totalVotes = poll.votes.length;
              const userVote = poll.votes.find(v => v.userId === user?.id);
              const isExpired = poll.expiresAt && new Date(poll.expiresAt) < new Date();

              return (
                <Card key={poll.id}>
                  <CardHeader className="pb-2">
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">{poll.question}</CardTitle>
                        <CardDescription>
                          Created {format(new Date(poll.createdAt), "MMM d, yyyy")}
                          {poll.expiresAt && ` • Ends ${format(new Date(poll.expiresAt), "MMM d, HH:mm")}`}
                          {isExpired && <Badge variant="secondary" className="ml-2">Ended</Badge>}
                        </CardDescription>
                      </div>
                      {(isHost || isCoHost) && (
                        <Button variant="ghost" size="icon" onClick={() => deletePollMutation.mutate(poll.id)}>
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {(poll.options as string[]).map((option, index) => {
                      const voteCount = poll.votes.filter(v => v.optionIndex === index).length;
                      const percentage = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
                      const isSelected = userVote?.optionIndex === index;

                      return (
                        <div key={index} className="space-y-1">
                          <div className="flex justify-between text-sm">
                            <span className="flex items-center gap-2">
                              {option}
                              {isSelected && <CheckCircle2 className="w-3 h-3 text-primary" />}
                            </span>
                            <span className="text-muted-foreground">{percentage}% ({voteCount})</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Progress value={percentage} className="h-2" />
                            {!userVote && !isExpired && (
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="h-6 text-xs"
                                onClick={() => voteMutation.mutate({ pollId: poll.id, optionIndex: index })}
                                disabled={voteMutation.isPending}
                              >
                                Vote
                              </Button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                  <CardFooter className="text-xs text-muted-foreground pt-0">
                    {totalVotes} votes total
                  </CardFooter>
                </Card>
              );
            })
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
