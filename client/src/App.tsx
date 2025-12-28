import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import NotFound from "@/pages/not-found";
import AuthPage from "@/pages/AuthPage";
import Dashboard from "@/pages/Dashboard";
import ExercisesPage from "@/pages/ExercisesPage";
import WorkoutBuilder from "@/pages/WorkoutBuilder";
import WorkoutPlayer from "@/pages/WorkoutPlayer";
import ProfilePage from "@/pages/ProfilePage";

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
    </div>;
  }

  if (!user) {
    return <AuthPage />;
  }

  return <Component {...rest} />;
}

function Router() {
  return (
    <Switch>
      <Route path="/auth" component={AuthPage} />
      <Route path="/">
        {() => <ProtectedRoute component={Dashboard} />}
      </Route>
      <Route path="/exercises">
        {() => <ProtectedRoute component={ExercisesPage} />}
      </Route>
      <Route path="/create">
        {() => <ProtectedRoute component={WorkoutBuilder} />}
      </Route>
      <Route path="/edit/:id">
        {() => <ProtectedRoute component={WorkoutBuilder} />}
      </Route>
      <Route path="/workout/:id">
        {() => <ProtectedRoute component={WorkoutPlayer} />}
      </Route>
      <Route path="/profile">
        {() => <ProtectedRoute component={ProfilePage} />}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Router />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
