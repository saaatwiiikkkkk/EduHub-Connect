import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Send, User as UserIcon, MoreVertical, Pencil, Trash2, X, Check, Paperclip, File, Download, Search } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { io, Socket } from "socket.io-client";
import { Message, User } from "@shared/schema";

export default function Chat() {
  const { user } = useAuth();
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [messageInput, setMessageInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [socket, setSocket] = useState<Socket | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [attachments, setAttachments] = useState<{ url: string; type: string; name: string }[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Fetch following/followers to chat with
  const { data: following } = useQuery<User[]>({
    queryKey: [`/api/users/${user?.id}/following`],
    enabled: !!user,
  });

  const { data: followers } = useQuery<User[]>({
    queryKey: [`/api/users/${user?.id}/followers`],
    enabled: !!user,
  });

  // Combine and deduplicate users
  const chatUsers = Array.from(
    new Map(
      [...(following || []), ...(followers || [])].map((u) => [u.id, u])
    ).values()
  );

  const filteredUsers = chatUsers.filter(u => 
    u.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (u.name && u.name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  // Fetch messages for selected user
  const { data: messages } = useQuery<Message[]>({
    queryKey: [`/api/messages/${selectedUser?.id}`],
    enabled: !!selectedUser,
    refetchInterval: 1000, // Fallback polling
  });

  useEffect(() => {
    const newSocket = io("/", {
      path: "/socket.io",
    });

    newSocket.on("connect", () => {
      console.log("Connected to socket server");
      if (user) {
        newSocket.emit("join_chat", user.id);
      }
    });

    newSocket.on("new_message", (message: Message) => {
      if (
        selectedUser &&
        (message.senderId === selectedUser.id ||
          message.senderId === user?.id)
      ) {
        queryClient.invalidateQueries({
          queryKey: [`/api/messages/${selectedUser.id}`],
        });
      }
    });

    newSocket.on("message_updated", () => {
      if (selectedUser) {
        queryClient.invalidateQueries({
          queryKey: [`/api/messages/${selectedUser.id}`],
        });
      }
    });

    newSocket.on("message_deleted", () => {
      if (selectedUser) {
        queryClient.invalidateQueries({
          queryKey: [`/api/messages/${selectedUser.id}`],
        });
      }
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [user, selectedUser]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("images", file);

    setIsUploading(true);
    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      setAttachments((prev) => [
        ...prev,
        { url: data.urls[0], type: file.type, name: file.name },
      ]);
    } catch (error) {
      console.error("Error uploading file:", error);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const sendMessage = () => {
    if ((!messageInput.trim() && attachments.length === 0) || !selectedUser || !socket || !user) return;

    const messageData = {
      senderId: user.id,
      receiverId: selectedUser.id,
      content: messageInput,
      attachments,
    };

    socket.emit("send_message", messageData);
    setMessageInput("");
    setAttachments([]);
    
    queryClient.invalidateQueries({
      queryKey: [`/api/messages/${selectedUser.id}`],
    });
  };

  const updateMessageMutation = useMutation({
    mutationFn: async ({ id, content }: { id: string; content: string }) => {
      await apiRequest("PATCH", `/api/messages/${id}`, { content });
    },
    onSuccess: () => {
      setEditingMessageId(null);
      setEditContent("");
      if (selectedUser) {
        queryClient.invalidateQueries({
          queryKey: [`/api/messages/${selectedUser.id}`],
        });
      }
    },
  });

  const deleteMessageMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/messages/${id}`);
    },
    onSuccess: () => {
      if (selectedUser) {
        queryClient.invalidateQueries({
          queryKey: [`/api/messages/${selectedUser.id}`],
        });
      }
    },
  });

  const startEditing = (message: Message) => {
    setEditingMessageId(message.id);
    setEditContent(message.content);
  };

  const saveEdit = () => {
    if (editingMessageId && editContent.trim()) {
      updateMessageMutation.mutate({ id: editingMessageId, content: editContent });
    }
  };

  const cancelEdit = () => {
    setEditingMessageId(null);
    setEditContent("");
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[calc(100vh-100px)]">
      {/* User List */}
      <Card className="md:col-span-1">
        <CardHeader>
          <CardTitle>Messages</CardTitle>
          <div className="relative mt-2">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search users..."
              className="pl-8"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[calc(100vh-220px)]">
            {filteredUsers.map((u) => (
              <div
                key={u.id}
                className={`p-4 flex items-center gap-3 cursor-pointer hover:bg-accent ${
                  selectedUser?.id === u.id ? "bg-accent" : ""
                }`}
                onClick={() => setSelectedUser(u)}
              >
                <Avatar>
                  <AvatarImage src={u.avatar || undefined} />
                  <AvatarFallback>{u.username[0]}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-medium">{u.username}</p>
                  <p className="text-xs text-muted-foreground">{u.role}</p>
                </div>
              </div>
            ))}
            {filteredUsers.length === 0 && (
              <div className="p-4 text-center text-muted-foreground">
                {searchQuery ? "No users found" : "Follow users to start chatting!"}
              </div>
            )}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Chat Window */}
      <Card className="md:col-span-2 flex flex-col">
        {selectedUser ? (
          <>
            <CardHeader className="border-b py-3">
              <div className="flex items-center gap-3">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={selectedUser.avatar || undefined} />
                  <AvatarFallback>{selectedUser.username[0]}</AvatarFallback>
                </Avatar>
                <CardTitle className="text-base">
                  {selectedUser.username}
                </CardTitle>
              </div>
            </CardHeader>
            <CardContent className="flex-1 p-0 flex flex-col overflow-hidden">
              <ScrollArea className="flex-1 p-4" ref={scrollRef}>
                <div className="space-y-4">
                  {messages?.map((msg) => {
                    const isMe = msg.senderId === user?.id;
                    const isEditing = editingMessageId === msg.id;

                    return (
                      <div
                        key={msg.id}
                        className={`flex ${
                          isMe ? "justify-end" : "justify-start"
                        } group`}
                      >
                        <div
                          className={`max-w-[70%] rounded-lg px-4 py-2 relative ${
                            isMe
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted"
                          }`}
                        >
                          {isEditing ? (
                            <div className="flex items-center gap-2">
                              <Input
                                value={editContent}
                                onChange={(e) => setEditContent(e.target.value)}
                                className="h-8 bg-background text-foreground"
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") saveEdit();
                                  if (e.key === "Escape") cancelEdit();
                                }}
                              />
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-6 w-6 hover:bg-white/20"
                                onClick={saveEdit}
                              >
                                <Check className="h-4 w-4" />
                              </Button>
                              <Button
                                size="icon"
                                variant="ghost"
                                className="h-6 w-6 hover:bg-white/20"
                                onClick={cancelEdit}
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ) : (
                            <>
                              {msg.attachments && msg.attachments.length > 0 && (
                                <div className="mb-2 space-y-2">
                                  {msg.attachments.map((att, i) => (
                                    <div key={i}>
                                      {att.type.startsWith("image/") ? (
                                        <div className="relative group inline-block">
                                          <img
                                            src={att.url}
                                            alt={att.name}
                                            className="max-w-full rounded-md max-h-48 object-cover cursor-pointer"
                                            onClick={() => window.open(att.url, '_blank')}
                                          />
                                          <a 
                                            href={`/api/download?url=${encodeURIComponent(att.url)}&name=${encodeURIComponent(att.name)}`}
                                            download
                                            className="absolute top-2 right-2 p-1.5 bg-black/50 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
                                            title="Download"
                                            onClick={(e) => e.stopPropagation()}
                                          >
                                            <Download className="h-4 w-4" />
                                          </a>
                                        </div>
                                      ) : (
                                        <a
                                          href={`/api/download?url=${encodeURIComponent(att.url)}&name=${encodeURIComponent(att.name)}`}
                                          download
                                          className="flex items-center gap-2 p-2 bg-background/20 rounded-md hover:bg-background/30 transition-colors group"
                                        >
                                          <File className="h-4 w-4" />
                                          <span className="text-sm underline truncate max-w-[200px]">
                                            {att.name}
                                          </span>
                                          <Download className="h-4 w-4 ml-auto opacity-0 group-hover:opacity-100 transition-opacity" />
                                        </a>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              )}
                              <p>{msg.content}</p>
                              <div className="flex flex-col items-end mt-1">
                                <span className="text-[10px] opacity-70">
                                  {new Date(msg.createdAt).toLocaleTimeString(
                                    [],
                                    {
                                      hour: "2-digit",
                                      minute: "2-digit",
                                    }
                                  )}
                                </span>
                                {msg.editedAt && (
                                  <span className="text-[10px] opacity-70 italic">
                                    Edited {new Date(msg.editedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                )}
                              </div>
                            </>
                          )}

                          {isMe && !isEditing && (
                            <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-6 w-6 hover:bg-black/10 dark:hover:bg-white/10"
                                  >
                                    <MoreVertical className="h-3 w-3" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem
                                    onClick={() => startEditing(msg)}
                                  >
                                    <Pencil className="mr-2 h-4 w-4" />
                                    Edit
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    className="text-destructive"
                                    onClick={() => deleteMessageMutation.mutate(msg.id)}
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
              <div className="p-4 border-t flex flex-col gap-2">
                {attachments.length > 0 && (
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {attachments.map((att, i) => (
                      <div key={i} className="relative group flex-shrink-0">
                        {att.type.startsWith("image/") ? (
                          <img
                            src={att.url}
                            alt={att.name}
                            className="h-16 w-16 object-cover rounded-md border"
                          />
                        ) : (
                          <div className="h-16 w-16 flex items-center justify-center bg-muted rounded-md border">
                            <File className="h-8 w-8 text-muted-foreground" />
                          </div>
                        )}
                        <button
                          onClick={() => setAttachments(attachments.filter((_, idx) => idx !== i))}
                          className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="file"
                    ref={fileInputRef}
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                  >
                    <Paperclip className="h-4 w-4" />
                  </Button>
                  <Input
                    placeholder="Type a message..."
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                  />
                  <Button size="icon" onClick={sendMessage} disabled={isUploading || (!messageInput.trim() && attachments.length === 0)}>
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-muted-foreground flex-col gap-4">
            <UserIcon className="h-16 w-16 opacity-20" />
            <p>Select a user to start chatting</p>
          </div>
        )}
      </Card>
    </div>
  );
}
