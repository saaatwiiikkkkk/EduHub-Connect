import { Link, useLocation } from "wouter";
import { LayoutDashboard, Code2, User, Settings, LogOut, Bell, Search, Menu } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useState } from "react";
import logo from "@assets/generated_images/eduhub_connect_logo.png";
import avatar from "@assets/generated_images/3d_student_avatar.png";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [isMobileOpen, setIsMobileOpen] = useState(false);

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
          <Link href="/profile">
            <Button variant="ghost" className={`w-full justify-start gap-3 ${location === '/profile' ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}`}>
              <User size={18} />
              Profile
            </Button>
          </Link>
        </nav>
      </div>

      <div className="mt-auto p-4 border-t border-white/5">
        <Button variant="ghost" className="w-full justify-start gap-3 text-muted-foreground hover:text-destructive hover:bg-destructive/10">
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
              />
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="relative text-muted-foreground hover:text-foreground">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-primary rounded-full animate-pulse"></span>
            </Button>
            <div className="h-8 w-[1px] bg-white/10 mx-1"></div>
            <Link href="/profile">
              <div className="flex items-center gap-3 cursor-pointer group">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-medium leading-none group-hover:text-primary transition-colors">Alex Chen</p>
                  <p className="text-xs text-muted-foreground">Student</p>
                </div>
                <Avatar className="h-9 w-9 border border-white/10 ring-2 ring-transparent group-hover:ring-primary/20 transition-all">
                  <AvatarImage src={avatar} />
                  <AvatarFallback>AC</AvatarFallback>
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
