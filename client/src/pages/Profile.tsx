import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from "recharts";
import avatar from "@assets/generated_images/3d_student_avatar.png";
import { MapPin, Link as LinkIcon, Mail, Github, Award, Code, Trophy, Star, GitBranch } from "lucide-react";

const SKILL_DATA = [
  { subject: 'React', A: 120, fullMark: 150 },
  { subject: 'Python', A: 98, fullMark: 150 },
  { subject: 'Design', A: 86, fullMark: 150 },
  { subject: 'Algorithms', A: 99, fullMark: 150 },
  { subject: 'Database', A: 85, fullMark: 150 },
  { subject: 'DevOps', A: 65, fullMark: 150 },
];

export function Profile() {
  return (
    <div className="space-y-6">
      {/* Header Profile Card */}
      <div className="glass-panel rounded-2xl p-8 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-32 bg-gradient-to-r from-primary/20 via-purple-500/20 to-blue-500/20"></div>
        <div className="relative pt-12 flex flex-col md:flex-row gap-6 items-end md:items-start">
          <div className="w-32 h-32 rounded-2xl p-1 bg-background/50 backdrop-blur-md shadow-2xl">
            <Avatar className="w-full h-full rounded-xl">
              <AvatarImage src={avatar} />
              <AvatarFallback>AC</AvatarFallback>
            </Avatar>
          </div>
          <div className="flex-1 space-y-2 text-center md:text-left">
            <h1 className="text-3xl font-display font-bold">Alex Chen</h1>
            <p className="text-muted-foreground text-lg">Full Stack Developer & Student</p>
            <div className="flex flex-wrap justify-center md:justify-start gap-4 text-sm text-muted-foreground pt-2">
              <span className="flex items-center gap-1"><MapPin size={16} /> San Francisco, CA</span>
              <span className="flex items-center gap-1"><Mail size={16} /> alex.chen@edu.hub</span>
              <span className="flex items-center gap-1"><LinkIcon size={16} /> alexchen.dev</span>
            </div>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="border-white/10 hover:bg-white/5">Edit Profile</Button>
            <Button className="bg-primary hover:bg-primary/90">Connect</Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Skill Matrix */}
        <Card className="glass-card border-0 col-span-1">
          <CardHeader>
            <CardTitle className="text-lg font-display">Skill Matrix</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={SKILL_DATA}>
                  <PolarGrid stroke="rgba(255,255,255,0.1)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: 'rgba(255,255,255,0.5)', fontSize: 12 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 150]} tick={false} axisLine={false} />
                  <Radar
                    name="Alex"
                    dataKey="A"
                    stroke="#8b5cf6"
                    strokeWidth={2}
                    fill="#8b5cf6"
                    fillOpacity={0.3}
                  />
                </RadarChart>
              </ResponsiveContainer>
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
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {[
                  { name: "Top Contributor", icon: Trophy, color: "text-yellow-500", bg: "bg-yellow-500/10" },
                  { name: "Code Master", icon: Code, color: "text-blue-500", bg: "bg-blue-500/10" },
                  { name: "Bug Hunter", icon: Award, color: "text-green-500", bg: "bg-green-500/10" },
                  { name: "Mentor", icon: Star, color: "text-purple-500", bg: "bg-purple-500/10" },
                ].map((badge, i) => (
                  <div key={i} className={`p-4 rounded-xl border border-white/5 flex flex-col items-center gap-3 text-center transition-all hover:scale-105 cursor-pointer ${badge.bg}`}>
                    <badge.icon className={`w-8 h-8 ${badge.color}`} />
                    <span className="font-semibold text-sm">{badge.name}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="glass-card border-0">
            <CardHeader>
              <CardTitle className="text-lg font-display">Recent Projects</CardTitle>
            </CardHeader>
            <CardContent>
               <div className="space-y-4">
                 {[
                   { name: "EduHub Connect Frontend", desc: "React + Tailwind + Vite", stars: 12, forks: 4 },
                   { name: "Weather API Wrapper", desc: "Python Flask Service", stars: 8, forks: 2 },
                 ].map((proj, i) => (
                   <div key={i} className="flex items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5 hover:border-primary/30 transition-colors">
                     <div>
                       <h4 className="font-bold mb-1 flex items-center gap-2">
                         <Github size={16} /> {proj.name}
                       </h4>
                       <p className="text-sm text-muted-foreground">{proj.desc}</p>
                     </div>
                     <div className="flex gap-4 text-sm text-muted-foreground">
                       <span className="flex items-center gap-1"><Star size={14} /> {proj.stars}</span>
                       <span className="flex items-center gap-1"><GitBranch size={14} /> {proj.forks}</span>
                     </div>
                   </div>
                 ))}
               </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
