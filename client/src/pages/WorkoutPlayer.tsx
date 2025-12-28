import { useState, useEffect } from "react";
import { useWorkout } from "@/hooks/use-workouts";
import { useRoute } from "wouter";
import { Layout } from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { Play, Pause, SkipForward, CheckCircle2, RotateCcw } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

// Helper to flatten the workout structure into a linear playlist
type PlaylistItem = {
  type: "exercise";
  setIndex: number;
  exerciseIndex: number;
  name: string;
  targetType: "reps" | "time";
  targetValue: number;
  restSeconds: number;
};

export default function WorkoutPlayer() {
  const [, params] = useRoute("/workout/:id");
  const { data: workout, isLoading } = useWorkout(Number(params?.id));
  const [playlist, setPlaylist] = useState<PlaylistItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [timer, setTimer] = useState(0);
  const [isResting, setIsResting] = useState(false);
  
  useEffect(() => {
    if (workout) {
      const items: PlaylistItem[] = [];
      // Flatten the workout
      // Note: This API returns sets -> exercises. 
      // The schema says sets have `rounds`. We need to duplicate exercises for rounds.
      workout.sets.sort((a: any, b: any) => a.order - b.order).forEach((set: any, sIdx: number) => {
        for (let r = 0; r < set.rounds; r++) {
          set.exercises.sort((a: any, b: any) => a.order - b.order).forEach((ex: any, exIdx: number) => {
            items.push({
              type: "exercise",
              setIndex: sIdx,
              exerciseIndex: exIdx,
              name: ex.exercise.name,
              targetType: ex.type,
              targetValue: ex.value,
              restSeconds: ex.restSeconds
            });
          });
        }
      });
      setPlaylist(items);
      setTimer(items[0]?.targetType === "time" ? items[0].targetValue : 0);
    }
  }, [workout]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isPlaying) {
      interval = setInterval(() => {
        setTimer((prev) => {
          if (prev <= 1) {
            // Timer finished
            if (isResting) {
              // Rest finished, next exercise
              setIsResting(false);
              handleNext();
              return 0; // Will be reset by handleNext
            } else {
              // Exercise finished (if timed)
              // If it's reps, timer doesn't auto-advance, user must click done
              // If it's time, we go to rest
              const current = playlist[currentIndex];
              if (current.targetType === "time") {
                startRest(current.restSeconds);
                return current.restSeconds;
              }
              return 0;
            }
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isPlaying, isResting, currentIndex, playlist]);

  const startRest = (seconds: number) => {
    if (seconds > 0) {
      setIsResting(true);
      setTimer(seconds);
    } else {
      handleNext();
    }
  };

  const handleNext = () => {
    if (currentIndex < playlist.length - 1) {
      const nextIndex = currentIndex + 1;
      setCurrentIndex(nextIndex);
      const nextItem = playlist[nextIndex];
      setTimer(nextItem.targetType === "time" ? nextItem.targetValue : 0);
      setIsPlaying(nextItem.targetType === "time"); // Auto start timed exercises
    } else {
      setIsPlaying(false);
      // Workout complete logic here
    }
  };

  const togglePlay = () => setIsPlaying(!isPlaying);

  if (isLoading || !playlist.length) return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
    </div>
  );

  const currentItem = playlist[currentIndex];
  const isLast = currentIndex === playlist.length - 1;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col relative overflow-hidden">
      {/* Background Ambience */}
      <div className={cn(
        "absolute inset-0 transition-colors duration-1000",
        isResting ? "bg-blue-900/20" : "bg-orange-900/10"
      )} />
      
      <header className="relative z-10 p-4 flex justify-between items-center backdrop-blur-sm bg-background/50">
        <Button variant="ghost" onClick={() => window.history.back()}>Close</Button>
        <div className="text-sm font-mono text-muted-foreground">
          {currentIndex + 1} / {playlist.length}
        </div>
      </header>

      <main className="flex-1 relative z-10 flex flex-col items-center justify-center p-6 text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={isResting ? "rest" : currentItem.name + currentIndex}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            className="w-full max-w-md"
          >
            {isResting ? (
              <div className="space-y-4">
                <span className="text-blue-400 font-bold tracking-widest uppercase">Rest Time</span>
                <div className="text-8xl font-bold font-mono text-blue-500 tabular-nums tracking-tighter">
                  {timer}
                </div>
                <p className="text-muted-foreground">Next: {playlist[currentIndex + 1]?.name}</p>
              </div>
            ) : (
              <div className="space-y-6">
                <span className="text-primary font-bold tracking-widest uppercase text-sm bg-primary/10 px-3 py-1 rounded-full">
                  Exercise
                </span>
                <h1 className="text-4xl md:text-5xl font-display font-bold leading-tight">
                  {currentItem.name}
                </h1>
                
                <div className="flex justify-center gap-4">
                  <div className="bg-card p-4 rounded-2xl min-w-[120px] border border-white/5">
                    <div className="text-3xl font-bold">{currentItem.targetValue}</div>
                    <div className="text-xs text-muted-foreground uppercase">{currentItem.targetType === "time" ? "Seconds" : "Reps"}</div>
                  </div>
                </div>

                {currentItem.targetType === "time" && (
                   <div className="text-6xl font-bold font-mono text-white tabular-nums tracking-tighter mt-8">
                     {timer}
                   </div>
                )}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="relative z-10 p-6 pb-12 bg-background/80 backdrop-blur-xl border-t border-white/10">
        <div className="max-w-md mx-auto flex items-center justify-between gap-4">
          <Button 
            size="icon" 
            variant="outline" 
            className="h-14 w-14 rounded-full border-white/10 hover:bg-white/5"
            onClick={() => {
              setTimer(currentItem.targetType === "time" ? currentItem.targetValue : 0);
              setIsPlaying(false);
            }}
          >
            <RotateCcw className="w-6 h-6" />
          </Button>

          {currentItem.targetType === "time" || isResting ? (
            <Button 
              size="icon" 
              className={cn(
                "h-20 w-20 rounded-full shadow-2xl transition-all duration-300",
                isPlaying ? "bg-amber-500 hover:bg-amber-600 shadow-amber-500/30" : "bg-primary hover:bg-primary/90 shadow-primary/30"
              )}
              onClick={togglePlay}
            >
              {isPlaying ? <Pause className="w-8 h-8 fill-current" /> : <Play className="w-8 h-8 fill-current ml-1" />}
            </Button>
          ) : (
            <Button 
              className="h-20 w-20 rounded-full bg-primary hover:bg-primary/90 shadow-2xl shadow-primary/30"
              onClick={() => startRest(currentItem.restSeconds)}
            >
              <CheckCircle2 className="w-10 h-10" />
            </Button>
          )}

          <Button 
            size="icon" 
            variant="outline" 
            className="h-14 w-14 rounded-full border-white/10 hover:bg-white/5"
            onClick={handleNext}
            disabled={isLast}
          >
            <SkipForward className="w-6 h-6" />
          </Button>
        </div>
      </footer>
    </div>
  );
}
