import { Layout } from "@/components/Layout";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { LogOut, User, Settings, Shield } from "lucide-react";

export default function ProfilePage() {
  const { user, logout } = useAuth();

  return (
    <Layout>
      <div className="space-y-8">
        <h1 className="text-3xl font-display font-bold">Profile</h1>

        <div className="bg-card border border-white/5 rounded-3xl p-6 flex flex-col items-center text-center">
          <div className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center mb-4 text-3xl font-bold text-primary">
            {user?.firstName?.charAt(0) || <User className="w-10 h-10" />}
          </div>
          <h2 className="text-2xl font-bold">{user?.firstName} {user?.lastName}</h2>
          <p className="text-muted-foreground">@{user?.username || "athlete"}</p>
        </div>

        <div className="space-y-2">
          <div className="bg-card border border-white/5 rounded-xl overflow-hidden">
            <button className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors">
              <div className="flex items-center gap-3">
                <Settings className="w-5 h-5 text-muted-foreground" />
                <span>App Settings</span>
              </div>
            </button>
            <div className="h-px bg-white/5" />
            <button className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors">
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-muted-foreground" />
                <span>Privacy & Security</span>
              </div>
            </button>
          </div>

          <Button 
            variant="destructive" 
            className="w-full h-12 rounded-xl mt-8"
            onClick={() => logout()}
          >
            <LogOut className="w-4 h-4 mr-2" /> Sign Out
          </Button>
        </div>
      </div>
    </Layout>
  );
}
