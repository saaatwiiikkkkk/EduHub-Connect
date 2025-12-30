import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocation } from "wouter";
import logo from "@assets/generated_images/eduhub_connect_logo.png";
import bg from "@assets/generated_images/abstract_mesh_gradient_background.png";

export function Login() {
  const [_, setLocation] = useLocation();

  const handleLogin = () => {
    setLocation("/dashboard");
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden">
      {/* Background Image with Overlay */}
      <div 
        className="absolute inset-0 z-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${bg})` }}
      >
        <div className="absolute inset-0 bg-background/60 backdrop-blur-sm"></div>
      </div>

      <Card className="w-full max-w-md z-10 glass-panel border-white/10 shadow-2xl">
        <CardHeader className="text-center space-y-4 pb-2">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-tr from-primary to-purple-500 p-[1px]">
             <div className="w-full h-full rounded-2xl bg-black overflow-hidden">
               <img src={logo} alt="EduHub" className="w-full h-full object-cover opacity-90" />
             </div>
          </div>
          <div>
            <CardTitle className="text-2xl font-display font-bold">Welcome Back</CardTitle>
            <CardDescription>Enter your credentials to access your workspace</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="student" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6 bg-black/20">
              <TabsTrigger value="student">Student</TabsTrigger>
              <TabsTrigger value="teacher">Teacher</TabsTrigger>
            </TabsList>
            
            <TabsContent value="student" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" placeholder="student@edu.hub" className="bg-black/20 border-white/10" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input id="password" type="password" className="bg-black/20 border-white/10" />
              </div>
            </TabsContent>
            
            <TabsContent value="teacher" className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="t-email">Work Email</Label>
                <Input id="t-email" placeholder="prof@edu.hub" className="bg-black/20 border-white/10" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="t-password">Password</Label>
                <Input id="t-password" type="password" className="bg-black/20 border-white/10" />
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <Button className="w-full bg-primary hover:bg-primary/90 text-lg font-medium h-11" onClick={handleLogin}>
            Sign In
          </Button>
          <div className="text-center text-xs text-muted-foreground">
            <a href="#" className="hover:text-primary transition-colors">Forgot password?</a>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
