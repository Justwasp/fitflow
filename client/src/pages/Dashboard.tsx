import { useWorkouts } from "@/hooks/use-workouts";
import { useAuth } from "@/hooks/use-auth";
import { Layout } from "@/components/Layout";
import { Plus, Play, Calendar, ChevronRight, Edit } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { user } = useAuth();
  const { data: workouts, isLoading } = useWorkouts();

  // Simple greeting based on time of day
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <Layout>
      <div className="space-y-8">
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary/20 via-primary/10 to-transparent p-8 border border-primary/20">
          <div className="relative z-10">
            <h1 className="text-3xl font-display font-bold mb-2">
              {greeting}, <br />
              <span className="text-primary">{user?.firstName || "Athlete"}</span>
            </h1>
            <p className="text-muted-foreground mb-6 max-w-xs">
              Ready to crush your goals today? You have {workouts?.length || 0} workouts saved.
            </p>
            <Link href="/create">
              <button className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-primary text-primary-foreground font-semibold shadow-lg shadow-primary/25 hover:shadow-xl hover:scale-105 transition-all duration-300">
                <Plus className="w-5 h-5" />
                New Workout
              </button>
            </Link>
          </div>
          
          {/* Decorative circles */}
          <div className="absolute -top-20 -right-20 w-64 h-64 bg-primary/20 rounded-full blur-3xl" />
          <div className="absolute bottom-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-2xl" />
        </section>

        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold">Your Workouts</h2>
            <button className="text-sm text-primary font-medium hover:text-primary/80 transition-colors">
              View All
            </button>
          </div>

          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-24 rounded-2xl bg-card/50 animate-pulse" />
              ))}
            </div>
          ) : workouts?.length === 0 ? (
            <div className="text-center py-12 rounded-3xl bg-card border border-dashed border-white/10">
              <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium mb-1">No workouts yet</h3>
              <p className="text-muted-foreground text-sm mb-4">Create your first routine to get started</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {workouts?.map((workout, idx) => (
                <motion.div
                  key={workout.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="group relative bg-card rounded-2xl p-5 border border-white/5 hover:border-primary/50 transition-all duration-300 hover:shadow-lg hover:shadow-black/20"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="font-bold text-lg mb-1 group-hover:text-primary transition-colors">
                        {workout.name}
                      </h3>
                      <p className="text-xs text-muted-foreground line-clamp-1">
                        {workout.description || "No description"}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <Link href={`/edit/${workout.id}`}>
                        <button className="p-2 rounded-full bg-blue-500/10 text-blue-500 hover:bg-blue-500 hover:text-white transition-all duration-300" data-testid={`button-edit-workout-${workout.id}`}>
                          <Edit className="w-4 h-4" />
                        </button>
                      </Link>
                      <Link href={`/workout/${workout.id}`}>
                        <button className="p-2 rounded-full bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground transition-all duration-300" data-testid={`button-play-workout-${workout.id}`}>
                          <Play className="w-4 h-4 ml-0.5" />
                        </button>
                      </Link>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs text-muted-foreground pt-4 border-t border-white/5">
                    <div className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(workout.createdAt || "").toLocaleDateString()}
                    </div>
                    <div className="flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                      Details <ChevronRight className="w-3 h-3" />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </section>
      </div>
    </Layout>
  );
}
