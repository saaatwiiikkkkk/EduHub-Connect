import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Heart, MessageSquare, Share2, MoreHorizontal, Image as ImageIcon, Send } from "lucide-react";
import { useState } from "react";
import avatar from "@assets/generated_images/3d_student_avatar.png";
import { motion } from "framer-motion";

const MOCK_POSTS = [
  {
    id: 1,
    author: "Sarah Johnson",
    role: "Teacher",
    avatar: "SJ",
    time: "2h ago",
    content: "Just uploaded the new lecture notes on Advanced React Hooks. Check out the 'Resources' tab! 📚 #ReactJS #WebDev",
    likes: 24,
    comments: 5,
    image: null
  },
  {
    id: 2,
    author: "David Lee",
    role: "Student",
    avatar: "DL",
    time: "4h ago",
    content: "Finally cracked the algorithm for the pathfinding assignment! 🧩 Here's a snippet of my visualization. Anyone want to pair program later?",
    likes: 45,
    comments: 12,
    image: "https://images.unsplash.com/photo-1555099962-4199c345e5dd?q=80&w=2070&auto=format&fit=crop"
  }
];

export function Feed() {
  const [posts, setPosts] = useState(MOCK_POSTS);

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Create Post */}
      <Card className="glass-panel border-0">
        <CardContent className="pt-6">
          <div className="flex gap-4">
            <Avatar className="h-10 w-10">
              <AvatarImage src={avatar} />
              <AvatarFallback>AC</AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <Input 
                placeholder="Share your learning milestone..." 
                className="bg-black/20 border-white/5 mb-4 focus-visible:ring-primary/50"
              />
              <div className="flex justify-between items-center">
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-primary">
                    <ImageIcon size={18} className="mr-2" />
                    Media
                  </Button>
                </div>
                <Button size="sm" className="bg-primary hover:bg-primary/90">
                  <Send size={16} className="mr-2" />
                  Post
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Feed */}
      <div className="space-y-4">
        {posts.map((post, i) => (
          <motion.div
            key={post.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <Card className="glass-card border-0 overflow-hidden group hover:bg-white/[0.02] transition-colors">
              <CardHeader className="flex flex-row items-start justify-between pb-2">
                <div className="flex gap-3">
                  <Avatar>
                    <AvatarFallback>{post.avatar}</AvatarFallback>
                  </Avatar>
                  <div>
                    <h3 className="font-semibold text-sm">{post.author}</h3>
                    <p className="text-xs text-muted-foreground">{post.role} • {post.time}</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                  <MoreHorizontal size={16} />
                </Button>
              </CardHeader>
              <CardContent className="pb-4">
                <p className="text-sm leading-relaxed mb-4 text-white/90">{post.content}</p>
                {post.image && (
                  <div className="rounded-lg overflow-hidden border border-white/5">
                    <img src={post.image} alt="Post content" className="w-full h-64 object-cover hover:scale-105 transition-transform duration-500" />
                  </div>
                )}
              </CardContent>
              <CardFooter className="pt-0 border-t border-white/5">
                <div className="flex w-full justify-between pt-4">
                  <Button variant="ghost" size="sm" className="flex-1 text-muted-foreground hover:text-pink-500 hover:bg-pink-500/10 transition-colors">
                    <Heart size={18} className="mr-2" />
                    {post.likes}
                  </Button>
                  <Button variant="ghost" size="sm" className="flex-1 text-muted-foreground hover:text-blue-500 hover:bg-blue-500/10 transition-colors">
                    <MessageSquare size={18} className="mr-2" />
                    {post.comments}
                  </Button>
                  <Button variant="ghost" size="sm" className="flex-1 text-muted-foreground hover:text-green-500 hover:bg-green-500/10 transition-colors">
                    <Share2 size={18} className="mr-2" />
                    Share
                  </Button>
                </div>
              </CardFooter>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
