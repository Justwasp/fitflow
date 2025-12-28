import { Play, Info } from "lucide-react";
import { type Exercise } from "@shared/schema";
import { motion } from "framer-motion";

interface ExerciseCardProps {
  exercise: Exercise;
  onClick?: () => void;
}

export function ExerciseCard({ exercise, onClick }: ExerciseCardProps) {
  return (
    <motion.div
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className="group relative overflow-hidden rounded-2xl bg-card border border-border p-4 hover:border-primary/50 transition-all duration-300 shadow-sm cursor-pointer"
    >
      <div className="absolute top-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity">
        <div className="bg-primary/10 p-1.5 rounded-full">
          <Info className="w-4 h-4 text-primary" />
        </div>
      </div>
      
      <div className="flex items-start justify-between">
        <div>
          <span className="inline-block px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground text-[10px] font-bold uppercase tracking-wider mb-2">
            {exercise.category}
          </span>
          <h3 className="text-lg font-bold text-foreground leading-tight group-hover:text-primary transition-colors">
            {exercise.name}
          </h3>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2 text-muted-foreground text-sm">
        {exercise.videoUrl && (
          <div className="flex items-center gap-1.5 text-xs text-primary font-medium">
            <Play className="w-3 h-3 fill-current" />
            Video Tutorial
          </div>
        )}
      </div>

      <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
    </motion.div>
  );
}
