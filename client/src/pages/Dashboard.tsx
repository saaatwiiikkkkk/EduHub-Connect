import { Feed } from "@/components/Feed";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trophy, TrendingUp, Calendar, Zap } from "lucide-react";
import { motion } from "framer-motion";

const STORIES = [
  { id: 1, user: "You", img: null, active: false },
  { id: 2, user: "Sarah", img: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&h=150&fit=crop", active: true },
  { id: 3, user: "Mike", img: "https://images.unsplash.com/photo-1599566150163-29194dcaad36?w=150&h=150&fit=crop", active: true },
  { id: 4, user: "Emma", img: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150&h=150&fit=crop", active: false },
];

export function Dashboard() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-7xl mx-auto">
      {/* Main Feed Area */}
      <div className="lg:col-span-8 space-y-6">
        {/* Stories */}
        <div className="glass-panel p-4 rounded-xl flex gap-4 overflow-x-auto pb-4 scrollbar-hide">
          {STORIES.map((story) => (
            <div key={story.id} className="flex flex-col items-center gap-2 min-w-[70px] cursor-pointer group">
              <div className={`w-16 h-16 rounded-full p-[2px] ${story.active ? 'bg-gradient-to-tr from-primary to-pink-500' : 'bg-white/10'}`}>
                <div className="w-full h-full rounded-full border-2 border-background overflow-hidden bg-black/50">
                  {story.img ? (
                    <img src={story.img} alt={story.user} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-white/5 text-xl font-bold">+</div>
                  )}
                </div>
              </div>
              <span className="text-xs text-muted-foreground font-medium group-hover:text-primary transition-colors">{story.user}</span>
            </div>
          ))}
        </div>

        <Feed />
      </div>

      {/* Right Sidebar Widgets */}
      <div className="lg:col-span-4 space-y-6 hidden lg:block">
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }}>
          <Card className="glass-card border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-lg flex items-center gap-2">
                  <Trophy className="text-yellow-500" size={20} />
                  Leaderboard
                </h3>
                <span className="text-xs text-muted-foreground">Weekly</span>
              </div>
              <div className="space-y-4">
                {[
                  { name: "Alex Chen", points: 2450, rank: 1 },
                  { name: "Sarah Johnson", points: 2100, rank: 2 },
                  { name: "Mike Ross", points: 1850, rank: 3 },
                ].map((user, i) => (
                  <div key={i} className="flex items-center justify-between p-2 rounded-lg hover:bg-white/5 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${i === 0 ? 'bg-yellow-500/20 text-yellow-500' : 'bg-white/10 text-muted-foreground'}`}>
                        {user.rank}
                      </div>
                      <span className="text-sm font-medium">{user.name}</span>
                    </div>
                    <Badge variant="secondary" className="bg-primary/10 text-primary hover:bg-primary/20">{user.points} pts</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }}>
          <Card className="glass-card border-0">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display font-bold text-lg flex items-center gap-2">
                  <TrendingUp className="text-green-500" size={20} />
                  Trending Topics
                </h3>
              </div>
              <div className="flex flex-wrap gap-2">
                {["#ReactJS", "#Python", "#DataScience", "#WebDev", "#AI", "#Design"].map((tag) => (
                  <Badge key={tag} variant="outline" className="cursor-pointer hover:bg-primary/20 hover:text-primary hover:border-primary/50 transition-all">
                    {tag}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
        
        <div className="p-4 rounded-xl bg-gradient-to-br from-primary/20 to-purple-500/10 border border-primary/20">
          <div className="flex items-center gap-3 mb-2">
            <Zap className="text-yellow-400 fill-yellow-400" size={18} />
            <h4 className="font-bold text-sm">Daily Challenge</h4>
          </div>
          <p className="text-sm text-muted-foreground mb-3">Complete the "Array Manipulation" kata within 30 mins.</p>
          <button className="w-full py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors">Start Now</button>
        </div>
      </div>
    </div>
  );
}
