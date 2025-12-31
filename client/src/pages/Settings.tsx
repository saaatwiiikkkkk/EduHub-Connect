import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Loader2 } from "lucide-react";

export function Settings() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [saveLogin, setSaveLogin] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newName, setNewName] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    if (user) {
      const accounts = JSON.parse(localStorage.getItem("savedAccounts") || "[]");
      const savedAccount = accounts.find((acc: any) => acc.id === user.id);
      setSaveLogin(!!(savedAccount && savedAccount.password));
      setNewUsername(user.username);
      setNewName(user.name || "");
    }
  }, [user]);

  const handleSaveLoginChange = (checked: boolean) => {
    if (!user) return;

    const accounts = JSON.parse(localStorage.getItem("savedAccounts") || "[]");
    const existingIndex = accounts.findIndex((acc: any) => acc.id === user.id);

    if (checked) {
      toast({
        title: "Action Required",
        description: "To enable this, please log out and log in again with 'Save login info' checked.",
      });
      setSaveLogin(false);
    } else {
      if (existingIndex >= 0) {
        const updatedAccount = { ...accounts[existingIndex] };
        delete updatedAccount.password;
        accounts[existingIndex] = updatedAccount;
        localStorage.setItem("savedAccounts", JSON.stringify(accounts));
        setSaveLogin(false);
        
        toast({
          title: "Settings Updated",
          description: "Your login details have been removed from this device.",
        });
      }
    }
  };

  const updateProfileMutation = useMutation({
    mutationFn: async (data: { name: string }) => {
      const res = await apiRequest("PATCH", "/api/user", data);
      return await res.json();
    },
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(["/api/user"], updatedUser);
      toast({
        title: "Profile Updated",
        description: "Your display name has been updated.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateUsernameMutation = useMutation({
    mutationFn: async (username: string) => {
      const res = await apiRequest("PATCH", "/api/user/username", { username });
      return await res.json();
    },
    onSuccess: (updatedUser) => {
      queryClient.setQueryData(["/api/user"], updatedUser);
      toast({
        title: "Username Updated",
        description: "Your username has been changed successfully.",
      });
    },
    onError: (error: Error) => {
      // Clean up error message
      const message = error.message.replace(/^\d+:\s*/, "");
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    },
  });

  const updatePasswordMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("PATCH", "/api/user/password", { 
        currentPassword, 
        newPassword 
      });
    },
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast({
        title: "Password Updated",
        description: "Your password has been changed successfully.",
      });
    },
    onError: (error: Error) => {
      const message = error.message.replace(/^\d+:\s*/, "");
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
    },
  });

  const handleProfileUpdate = () => {
    if (newName === user?.name) return;
    updateProfileMutation.mutate({ name: newName });
  };

  const handleUsernameUpdate = () => {
    if (newUsername === user?.username) return;
    updateUsernameMutation.mutate(newUsername);
  };

  const handlePasswordUpdate = () => {
    if (newPassword !== confirmPassword) {
      toast({
        title: "Error",
        description: "New passwords do not match.",
        variant: "destructive",
      });
      return;
    }
    updatePasswordMutation.mutate();
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto pb-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Settings</h1>
        <p className="text-muted-foreground">Manage your account settings and preferences.</p>
      </div>

      <Card className="glass-panel border-white/10">
        <CardHeader>
          <CardTitle>Account Information</CardTitle>
          <CardDescription>Update your public profile information.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Display Name</Label>
            <div className="flex gap-2">
              <Input 
                id="name" 
                value={newName} 
                onChange={(e) => setNewName(e.target.value)}
                className="bg-black/20 border-white/10"
                placeholder="Your full name"
              />
              <Button 
                onClick={handleProfileUpdate}
                disabled={updateProfileMutation.isPending || newName === user?.name}
              >
                {updateProfileMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">This name will be displayed on your profile and posts. It does not need to be unique.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <div className="flex gap-2">
              <Input 
                id="username" 
                value={newUsername} 
                onChange={(e) => setNewUsername(e.target.value)}
                className="bg-black/20 border-white/10"
              />
              <Button 
                onClick={handleUsernameUpdate}
                disabled={updateUsernameMutation.isPending || newUsername === user?.username}
              >
                {updateUsernameMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">This is your unique identifier for login and mentions.</p>
          </div>
        </CardContent>
      </Card>

      <Card className="glass-panel border-white/10">
        <CardHeader>
          <CardTitle>Security</CardTitle>
          <CardDescription>Manage your password and login preferences.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between space-x-2 pb-4 border-b border-white/5">
            <div className="space-y-1">
              <Label htmlFor="save-login">Save Login Details</Label>
              <p className="text-sm text-muted-foreground">
                Save your password on this device for easier login.
              </p>
            </div>
            <Switch
              id="save-login"
              checked={saveLogin}
              onCheckedChange={handleSaveLoginChange}
            />
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-medium">Change Password</h3>
            <div className="space-y-2">
              <Label htmlFor="current-password">Current Password</Label>
              <Input 
                id="current-password" 
                type="password" 
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="bg-black/20 border-white/10"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="new-password">New Password</Label>
                <Input 
                  id="new-password" 
                  type="password" 
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="bg-black/20 border-white/10"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirm New Password</Label>
                <Input 
                  id="confirm-password" 
                  type="password" 
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="bg-black/20 border-white/10"
                />
              </div>
            </div>
            <Button 
              onClick={handlePasswordUpdate}
              disabled={updatePasswordMutation.isPending || !currentPassword || !newPassword}
              className="w-full sm:w-auto"
            >
              {updatePasswordMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Update Password
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
