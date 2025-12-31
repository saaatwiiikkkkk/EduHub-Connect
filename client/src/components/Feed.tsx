import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Heart, MessageSquare, Share2, MoreHorizontal, Image as ImageIcon, Send, Loader2, Trash2, ChevronDown, ChevronUp, Pencil, X, Check } from "lucide-react";
import { useState, useRef } from "react";
import avatar from "@assets/generated_images/3d_student_avatar.png";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Post, InsertPost, Comment } from "@shared/schema";
import { formatDistanceToNow } from "date-fns";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { PostReaction } from "@shared/schema";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";

const parseImages = (imageString: string | null): string[] => {
  if (!imageString) return [];
  try {
    const parsed = JSON.parse(imageString);
    if (Array.isArray(parsed)) return parsed;
    return [imageString];
  } catch {
    return [imageString];
  }
};

function PostReactions({ postId }: { postId: string }) {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: reactions } = useQuery<PostReaction[]>({
    queryKey: [`/api/posts/${postId}/reactions`],
  });

  const userReaction = reactions?.find(r => r.userId === user?.id);
  const reactionCount = reactions?.length || 0;

  const toggleReactionMutation = useMutation({
    mutationFn: async (type: string) => {
      if (userReaction?.type === type) {
        await apiRequest("DELETE", `/api/posts/${postId}/reactions`);
      } else {
        await apiRequest("POST", `/api/posts/${postId}/reactions`, { type });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/posts/${postId}/reactions`] });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update reaction",
        variant: "destructive",
      });
    }
  });

  const reactionsMap = {
    like: "❤️",
    love: "😍",
    laugh: "😂",
    wow: "😮",
    sad: "😢",
    angry: "😡",
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button 
          variant="ghost" 
          size="sm" 
          className={`flex-1 ${userReaction ? "text-red-500 bg-red-500/10" : "text-muted-foreground hover:text-red-500 hover:bg-red-500/10"}`}
        >
          <span className="mr-2 text-lg flex items-center">
            {userReaction ? reactionsMap[userReaction.type as keyof typeof reactionsMap] : <Heart size={18} />}
          </span>
          {reactionCount > 0 ? reactionCount : "Like"}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2 flex gap-2 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        {Object.entries(reactionsMap).map(([type, emoji]) => (
          <button
            key={type}
            className={`text-2xl hover:scale-125 transition-transform p-1 rounded ${userReaction?.type === type ? 'bg-primary/20' : ''}`}
            onClick={() => toggleReactionMutation.mutate(type)}
            title={type}
          >
            {emoji}
          </button>
        ))}
      </PopoverContent>
    </Popover>
  );
}

function PostComments({ postId }: { postId: string }) {
  const [commentContent, setCommentContent] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: comments, isLoading } = useQuery<(Comment & { author: string })[]>({
    queryKey: [`/api/posts/${postId}/comments`],
  });

  const createCommentMutation = useMutation({
    mutationFn: async (content: string) => {
      const res = await apiRequest("POST", `/api/posts/${postId}/comments`, { content });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/posts/${postId}/comments`] });
      setCommentContent("");
    },
  });

  const commentsList = comments || [];
  const showCollapse = commentsList.length > 2;

  return (
    <div className="pt-4 border-t border-white/5 space-y-4">
      <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin mx-auto" />
        ) : commentsList.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center">No comments yet.</p>
        ) : (
          <>
            {showCollapse ? (
              <Collapsible open={isOpen} onOpenChange={setIsOpen} className="w-full">
                <CollapsibleTrigger asChild>
                  <Button variant="ghost" size="sm" className="w-full flex justify-between items-center p-0 h-auto text-xs text-muted-foreground hover:text-primary mb-2">
                    <span>{isOpen ? "Hide comments" : `View all ${commentsList.length} comments`}</span>
                    {isOpen ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-3">
                  {commentsList.map((comment) => (
                    <div key={comment.id} className="flex gap-2 text-sm">
                      <span className="font-bold text-primary">{comment.author}</span>
                      <span className="text-muted-foreground">{comment.content}</span>
                    </div>
                  ))}
                </CollapsibleContent>
              </Collapsible>
            ) : (
              commentsList.map((comment) => (
                <div key={comment.id} className="flex gap-2 text-sm">
                  <span className="font-bold text-primary">{comment.author}</span>
                  <span className="text-muted-foreground">{comment.content}</span>
                </div>
              ))
            )}
          </>
        )}
      </div>
      <div className="flex gap-2">
        <Input 
          placeholder="Write a comment..." 
          className="h-8 text-xs bg-black/20 border-white/5"
          value={commentContent}
          onChange={(e) => setCommentContent(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && createCommentMutation.mutate(commentContent)}
        />
        <Button 
          size="sm" 
          variant="ghost" 
          className="h-8 w-8 p-0"
          onClick={() => createCommentMutation.mutate(commentContent)}
          disabled={!commentContent}
        >
          <Send size={14} />
        </Button>
      </div>
    </div>
  );
}

export function Feed() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [newPostContent, setNewPostContent] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [activeCommentPost, setActiveCommentPost] = useState<string | null>(null);
  const [editingPost, setEditingPost] = useState<string | null>(null);
  const [editContent, setEditContent] = useState("");
  const [editImageUrls, setEditImageUrls] = useState<string[]>([]);
  const [viewingImage, setViewingImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const editFileInputRef = useRef<HTMLInputElement>(null);

  const { data: posts, isLoading } = useQuery<(Post & { author: string; role: string; avatar: string })[]>({
    queryKey: ["/api/posts"],
  });

  const uploadMutation = useMutation({
    mutationFn: async (files: FileList) => {
      const formData = new FormData();
      Array.from(files).forEach(file => {
        formData.append("images", file);
      });
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      return res.json();
    },
    onSuccess: (data) => {
      setImageUrls(prev => [...prev, ...data.urls]);
      toast({
        title: "Images uploaded",
        description: "Your images have been uploaded successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Upload failed",
        description: "Could not upload images.",
        variant: "destructive",
      });
    },
  });

  const editUploadMutation = useMutation({
    mutationFn: async (files: FileList) => {
      const formData = new FormData();
      Array.from(files).forEach(file => {
        formData.append("images", file);
      });
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("Upload failed");
      return res.json();
    },
    onSuccess: (data) => {
      setEditImageUrls(prev => [...prev, ...data.urls]);
      toast({
        title: "Images uploaded",
        description: "Your images have been uploaded successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Upload failed",
        description: "Could not upload images.",
        variant: "destructive",
      });
    },
  });

  const updatePostMutation = useMutation({
    mutationFn: async ({ id, content, image }: { id: string, content: string, image?: string | null }) => {
      const res = await apiRequest("PATCH", `/api/posts/${id}`, { content, image });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
      setEditingPost(null);
      setEditContent("");
      setEditImageUrls([]);
      toast({
        title: "Post updated",
        description: "Your changes have been saved.",
      });
    },
    onError: () => {
      toast({
        title: "Update failed",
        description: "Could not update post.",
        variant: "destructive",
      });
    }
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      uploadMutation.mutate(e.target.files);
    }
  };

  const handleEditFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      editUploadMutation.mutate(e.target.files);
    }
  };

  const startEditing = (post: Post) => {
    setEditingPost(post.id);
    setEditContent(post.content);
    setEditImageUrls(parseImages(post.image));
  };

  const cancelEditing = () => {
    setEditingPost(null);
    setEditContent("");
    setEditImageUrls([]);
  };

  const saveEdit = () => {
    if (!editingPost || !editContent.trim()) return;
    updatePostMutation.mutate({
      id: editingPost,
      content: editContent,
      image: editImageUrls.length > 0 ? JSON.stringify(editImageUrls) : null
    });
  };

  const createPostMutation = useMutation({
    mutationFn: async (post: InsertPost) => {
      const res = await apiRequest("POST", "/api/posts", post);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
      setNewPostContent("");
      setImageUrls([]);
      toast({
        title: "Post created",
        description: "Your post has been shared with the community.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create post.",
        variant: "destructive",
      });
    }
  });

  const deletePostMutation = useMutation({
    mutationFn: async (postId: string) => {
      await apiRequest("DELETE", `/api/posts/${postId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
      toast({
        title: "Post deleted",
        description: "Your post has been removed.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete post.",
        variant: "destructive",
      });
    }
  });

  const handlePost = () => {
    if (!newPostContent.trim()) return;
    createPostMutation.mutate({ 
      content: newPostContent,
      image: imageUrls.length > 0 ? JSON.stringify(imageUrls) : undefined
    });
  };

  const removeImage = (index: number) => {
    setImageUrls(prev => prev.filter((_, i) => i !== index));
  };

  const removeEditImage = (index: number) => {
    setEditImageUrls(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <Dialog open={!!viewingImage} onOpenChange={() => setViewingImage(null)}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden bg-black/90 border-white/10">
          <div className="relative w-full h-full flex items-center justify-center">
             {viewingImage && <img src={viewingImage} className="max-w-full max-h-[80vh] object-contain" alt="Full view" />}
          </div>
        </DialogContent>
      </Dialog>

      {/* Create Post */}
      <Card className="glass-panel border-0">
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <Avatar className="h-10 w-10">
              <AvatarImage src={user?.avatar || avatar} />
              <AvatarFallback>{(user?.username || "User").substring(0, 2).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <Input 
                placeholder="Share your learning milestone..." 
                className="bg-black/20 border-white/5 mb-4 focus-visible:ring-primary/50"
                value={newPostContent}
                onChange={(e) => setNewPostContent(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handlePost();
                  }
                }}
              />
              
              {imageUrls.length > 0 && (
                <div className="mb-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {imageUrls.map((url, index) => (
                    <div key={index} className="relative rounded-lg overflow-hidden border border-white/10 aspect-square group">
                      <img 
                        src={url} 
                        alt={`Preview ${index}`} 
                        className="w-full h-full object-cover cursor-pointer transition-transform group-hover:scale-105" 
                        onClick={() => setViewingImage(url)}
                      />
                      <Button
                        size="icon"
                        variant="destructive"
                        className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeImage(index);
                        }}
                      >
                        <Trash2 size={12} />
                      </Button>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-between items-center">
                <div className="flex gap-2">
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*"
                    multiple
                    onChange={handleFileSelect}
                  />
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className={`text-muted-foreground hover:text-primary hover:bg-primary/10 ${imageUrls.length > 0 ? "text-primary bg-primary/10" : ""}`}
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadMutation.isPending}
                  >
                    {uploadMutation.isPending ? <Loader2 className="animate-spin mr-2" size={18} /> : <ImageIcon size={18} className="mr-2" />}
                    Photos
                  </Button>
                </div>
                <Button 
                  size="sm" 
                  className="bg-primary hover:bg-primary/90"
                  onClick={handlePost}
                  disabled={createPostMutation.isPending || !newPostContent.trim()}
                >
                  {createPostMutation.isPending ? <Loader2 className="animate-spin" /> : <Send size={16} className="mr-2" />}
                  Post
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Feed Stream */}
      <div className="space-y-6">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : posts?.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <p>No posts yet. Follow other users to see their updates here!</p>
          </div>
        ) : (
          posts?.map((post, index) => (
            <motion.div
              key={post.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="glass-card border-0 overflow-hidden">
                <CardHeader className="flex flex-row items-start gap-4 pb-2">
                  <Avatar>
                    <AvatarImage src={post.avatar && post.avatar !== "AC" ? post.avatar : avatar} />
                    <AvatarFallback>{post.author.substring(0, 2).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold text-sm">{post.author}</h3>
                        <p className="text-xs text-muted-foreground">{post.role} • {formatDistanceToNow(new Date(post.createdAt || new Date()), { addSuffix: true })}</p>
                      </div>
                      {user?.id === post.userId && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <MoreHorizontal size={16} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => startEditing(post)}>
                              <Pencil size={14} className="mr-2" /> Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              className="text-destructive focus:text-destructive"
                              onClick={() => deletePostMutation.mutate(post.id)}
                            >
                              <Trash2 size={14} className="mr-2" /> Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pb-2">
                  {editingPost === post.id ? (
                    <div className="space-y-4">
                      <Input
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="bg-black/20 border-white/10"
                      />
                      
                      {editImageUrls.length > 0 && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {editImageUrls.map((url, index) => (
                            <div key={index} className="relative rounded-lg overflow-hidden border border-white/10 aspect-square group">
                              <img 
                                src={url} 
                                alt={`Edit preview ${index}`} 
                                className="w-full h-full object-cover cursor-pointer transition-transform group-hover:scale-105" 
                                onClick={() => setViewingImage(url)}
                              />
                              <Button
                                size="icon"
                                variant="destructive"
                                className="absolute top-2 right-2 h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removeEditImage(index);
                                }}
                              >
                                <Trash2 size={12} />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="flex justify-between items-center">
                        <div className="flex gap-2">
                          <input 
                            type="file" 
                            ref={editFileInputRef} 
                            className="hidden" 
                            accept="image/*"
                            multiple
                            onChange={handleEditFileSelect}
                          />
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-muted-foreground hover:text-primary hover:bg-primary/10"
                            onClick={() => editFileInputRef.current?.click()}
                            disabled={editUploadMutation.isPending}
                          >
                            {editUploadMutation.isPending ? <Loader2 className="animate-spin mr-2" size={14} /> : <ImageIcon size={14} className="mr-2" />}
                            Add Photos
                          </Button>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" variant="ghost" onClick={cancelEditing}>
                            <X size={14} className="mr-2" /> Cancel
                          </Button>
                          <Button size="sm" onClick={saveEdit} disabled={updatePostMutation.isPending}>
                            {updatePostMutation.isPending ? <Loader2 className="animate-spin mr-2" size={14} /> : <Check size={14} className="mr-2" />}
                            Save
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{post.content}</p>
                      {post.image && (
                        <div className="mt-3">
                          {(() => {
                            const images = parseImages(post.image);
                            if (images.length === 0) return null;
                            if (images.length === 1) {
                              return (
                                <div className="rounded-lg overflow-hidden border border-white/10 cursor-pointer" onClick={() => setViewingImage(images[0])}>
                                  <img src={images[0]} alt="Post content" className="w-full h-auto object-cover" />
                                </div>
                              );
                            }
                            return (
                              <div className="grid grid-cols-2 gap-2">
                                {images.map((img, idx) => (
                                  <div 
                                    key={idx}
                                    className="rounded-lg overflow-hidden border border-white/10 aspect-square cursor-pointer group"
                                    onClick={() => setViewingImage(img)}
                                  >
                                    <img 
                                      src={img} 
                                      alt={`Post content ${idx + 1}`} 
                                      className="w-full h-full object-cover transition-transform group-hover:scale-105" 
                                    />
                                  </div>
                                ))}
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </>
                  )}
                </CardContent>
                <CardFooter className="flex flex-col items-stretch pt-2">
                  <div className="flex justify-between w-full border-t border-white/5 pt-2">
                    <PostReactions postId={post.id} />
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className={`flex-1 ${activeCommentPost === post.id ? "text-primary bg-primary/10" : "text-muted-foreground hover:text-primary hover:bg-primary/10"}`}
                      onClick={() => setActiveCommentPost(activeCommentPost === post.id ? null : post.id)}
                    >
                      <MessageSquare size={18} className="mr-2" /> Comment
                    </Button>
                    <Button variant="ghost" size="sm" className="flex-1 text-muted-foreground hover:text-blue-500 hover:bg-blue-500/10">
                      <Share2 size={18} className="mr-2" /> Share
                    </Button>
                  </div>
                  <AnimatePresence>
                    {activeCommentPost === post.id && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden"
                      >
                        <PostComments postId={post.id} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </CardFooter>
              </Card>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
