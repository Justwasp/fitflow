import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Import and re-export Replit Auth tables
export * from "./models/auth";

// === TABLE DEFINITIONS ===

export const exercises = pgTable("exercises", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  videoUrl: text("video_url"),
  category: text("category").notNull(), // kettlebell, dumbbell, calisthenic, yoga, tai_chi
  isCustom: boolean("is_custom").default(false),
  userId: text("user_id"), // References Replit Auth user ID (string UUID)
});

export const workouts = pgTable("workouts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  userId: text("user_id").notNull(), // References Replit Auth user ID
  isPublic: boolean("is_public").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const workoutSets = pgTable("workout_sets", {
  id: serial("id").primaryKey(),
  workoutId: integer("workout_id").references(() => workouts.id).notNull(),
  order: integer("order").notNull(),
  rounds: integer("rounds").default(1).notNull(),
});

export const setExercises = pgTable("set_exercises", {
  id: serial("id").primaryKey(),
  workoutSetId: integer("workout_set_id").references(() => workoutSets.id).notNull(),
  exerciseId: integer("exercise_id").references(() => exercises.id).notNull(),
  order: integer("order").notNull(),
  type: text("type").notNull(), // "reps" or "time"
  value: integer("value").notNull(), // count or seconds
  restSeconds: integer("rest_seconds").default(0),
});

// === RELATIONS ===

export const exercisesRelations = relations(exercises, ({ one }) => ({
  // Relations to user can be added if needed
}));

export const workoutsRelations = relations(workouts, ({ one, many }) => ({
  sets: many(workoutSets),
}));

export const workoutSetsRelations = relations(workoutSets, ({ one, many }) => ({
  workout: one(workouts, {
    fields: [workoutSets.workoutId],
    references: [workouts.id],
  }),
  exercises: many(setExercises),
}));

export const setExercisesRelations = relations(setExercises, ({ one }) => ({
  set: one(workoutSets, {
    fields: [setExercises.workoutSetId],
    references: [workoutSets.id],
  }),
  exercise: one(exercises, {
    fields: [setExercises.exerciseId],
    references: [exercises.id],
  }),
}));

// === SCHEMAS ===

export const insertExerciseSchema = createInsertSchema(exercises).omit({ id: true });
export const insertWorkoutSchema = createInsertSchema(workouts).omit({ id: true, createdAt: true });
export const insertWorkoutSetSchema = createInsertSchema(workoutSets).omit({ id: true });
export const insertSetExerciseSchema = createInsertSchema(setExercises).omit({ id: true });

// === EXPLICIT TYPES ===

export type Exercise = typeof exercises.$inferSelect;
export type InsertExercise = z.infer<typeof insertExerciseSchema>;

export type Workout = typeof workouts.$inferSelect;
export type InsertWorkout = z.infer<typeof insertWorkoutSchema>;

export type WorkoutSet = typeof workoutSets.$inferSelect;
export type InsertWorkoutSet = z.infer<typeof insertWorkoutSetSchema>;

export type SetExercise = typeof setExercises.$inferSelect;
export type InsertSetExercise = z.infer<typeof insertSetExerciseSchema>;

// Complex Types for API
export type WorkoutWithDetails = Workout & {
  sets: (WorkoutSet & {
    exercises: (SetExercise & {
      exercise: Exercise
    })[]
  })[]
};
