import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertUserSchema, InsertUser } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import logo from "@assets/generated_images/eduhub_connect_logo.png";
import bg from "@assets/generated_images/abstract_mesh_gradient_background.png";
import { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Checkbox } from "@/components/ui/checkbox";
import { X } from "lucide-react";

export function Login() {
  const [_, setLocation] = useLocation();
  const { user, loginMutation, registerMutation } = useAuth();
  const [savedAccounts, setSavedAccounts] = useState<any[]>([]);
  const [rememberMe, setRememberMe] = useState(false);
  const [lastPassword, setLastPassword] = useState("");

  useEffect(() => {
    try {
      const accounts = JSON.parse(localStorage.getItem("savedAccounts") || "[]");
      setSavedAccounts(accounts);
    } catch (e) {
      console.error("Failed to parse saved accounts", e);
      setSavedAccounts([]);
    }
  }, []);

  useEffect(() => {
    if (user) {
      try {
        const accounts = JSON.parse(localStorage.getItem("savedAccounts") || "[]");
        const existingIndex = accounts.findIndex((u: any) => u.id === user.id);
        
        const accountData: any = { 
          id: user.id, 
          username: user.username, 
          avatar: user.avatar,
          name: user.name 
        };

        if (rememberMe && lastPassword) {
          accountData.password = lastPassword;
        } else if (existingIndex >= 0 && accounts[existingIndex].password) {
          accountData.password = accounts[existingIndex].password;
        }

        if (existingIndex >= 0) {
          accounts[existingIndex] = { ...accounts[existingIndex], ...accountData };
        } else {
          accounts.push(accountData);
        }
        
        localStorage.setItem("savedAccounts", JSON.stringify(accounts));
      } catch (e) {
        console.error("Failed to update saved accounts", e);
      }
      setLocation("/dashboard");
    }
  }, [user, setLocation, rememberMe, lastPassword]);

  const removeAccount = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const newAccounts = savedAccounts.filter(acc => acc.id !== id);
    setSavedAccounts(newAccounts);
    localStorage.setItem("savedAccounts", JSON.stringify(newAccounts));
  };

  const form = useForm<InsertUser>({
    resolver: zodResolver(insertUserSchema),
    defaultValues: {
      username: "",
      password: "",
      role: "Student",
    },
  });

  const registerForm = useForm<InsertUser>({
    resolver: zodResolver(insertUserSchema),
    defaultValues: {
      username: "",
      password: "",
      role: "Student",
    },
  });

  const onLogin = (data: InsertUser) => {
    setLastPassword(data.password);
    loginMutation.mutate(data);
  };

  const onRegister = (data: InsertUser) => {
    registerMutation.mutate(data);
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
            <CardTitle className="text-2xl font-display font-bold">EduHub Connect</CardTitle>
            <CardDescription>Your academic social workspace</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="login" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6 bg-black/20">
              <TabsTrigger value="login">Login</TabsTrigger>
              <TabsTrigger value="register">Register</TabsTrigger>
            </TabsList>
            
            <TabsContent value="login">
              {savedAccounts.length > 0 && (
                <div className="mb-6">
                  <Label className="text-xs text-muted-foreground uppercase tracking-wider mb-3 block">Recent Accounts</Label>
                  <div className="grid grid-cols-2 gap-3">
                    {savedAccounts.map((acc) => (
                      <div 
                        key={acc.id}
                        className="relative flex items-center gap-3 p-3 rounded-lg bg-white/5 border border-white/10 hover:border-primary/50 hover:bg-white/10 cursor-pointer transition-all group"
                        onClick={() => {
                          form.setValue("username", acc.username);
                          if (acc.password) {
                            form.setValue("password", acc.password);
                          }
                        }}
                      >
                        <Avatar className="h-8 w-8">
                          <AvatarImage src={acc.avatar} />
                          <AvatarFallback>{acc.username.substring(0, 2).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div className="overflow-hidden">
                          <p className="text-sm font-medium truncate">{acc.name || acc.username}</p>
                          <p className="text-xs text-muted-foreground truncate">@{acc.username}</p>
                        </div>
                        <button 
                          onClick={(e) => removeAccount(e, acc.id)}
                          className="absolute -top-1 -right-1 bg-destructive text-white rounded-full p-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X size={10} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <div className="relative my-6">
                    <div className="absolute inset-0 flex items-center">
                      <span className="w-full border-t border-white/10" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                      <span className="bg-background px-2 text-muted-foreground">Or login with</span>
                    </div>
                  </div>
                </div>
              )}

              <Form {...form}>
                <form onSubmit={form.handleSubmit(onLogin)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Username</FormLabel>
                        <FormControl>
                          <Input placeholder="student" className="bg-black/20 border-white/10" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <Input type="password" className="bg-black/20 border-white/10" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div className="flex items-center space-x-2">
                    <Checkbox 
                      id="rememberMe" 
                      checked={rememberMe}
                      onCheckedChange={(checked) => setRememberMe(checked as boolean)}
                    />
                    <label
                      htmlFor="rememberMe"
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      Save login info
                    </label>
                  </div>
                  <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={loginMutation.isPending}>
                    {loginMutation.isPending ? "Signing in..." : "Sign In"}
                  </Button>
                </form>
              </Form>
            </TabsContent>
            
            <TabsContent value="register">
              <Form {...registerForm}>
                <form onSubmit={registerForm.handleSubmit(onRegister)} className="space-y-4">
                  <FormField
                    control={registerForm.control}
                    name="username"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Username</FormLabel>
                        <FormControl>
                          <Input placeholder="Choose a username" className="bg-black/20 border-white/10" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={registerForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <Input type="password" className="bg-black/20 border-white/10" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={registerForm.control}
                    name="role"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Role</FormLabel>
                        <FormControl>
                          <select 
                            className="flex h-10 w-full rounded-md border border-white/10 bg-black/20 px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                            {...field}
                            value={field.value || ""}
                          >
                            <option value="Student">Student</option>
                            <option value="Teacher">Teacher</option>
                          </select>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" className="w-full bg-primary hover:bg-primary/90" disabled={registerMutation.isPending}>
                    {registerMutation.isPending ? "Creating account..." : "Create Account"}
                  </Button>
                </form>
              </Form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

