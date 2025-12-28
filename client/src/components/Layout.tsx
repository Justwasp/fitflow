import { ReactNode } from "react";
import { BottomNav } from "./BottomNav";
import { useAuth } from "@/hooks/use-auth";
import { LogOut } from "lucide-react";

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-background text-foreground pb-20">
      <header className="sticky top-0 z-40 w-full backdrop-blur-xl bg-background/50 border-b border-white/5">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center shadow-lg shadow-primary/25">
              <span className="font-bold text-white text-lg">F</span>
            </div>
            <span className="font-display font-bold text-xl tracking-tight">FitFlow</span>
          </div>
          
          {user && (
            <button
              onClick={() => logout()}
              className="p-2 rounded-full hover:bg-white/5 text-muted-foreground hover:text-foreground transition-colors"
            >
              <LogOut className="w-5 h-5" />
            </button>
          )}
        </div>
      </header>
      
      <main className="max-w-4xl mx-auto px-4 py-6 animate-in fade-in duration-500">
        {children}
      </main>
      
      {user && <BottomNav />}
    </div>
  );
}
