import { pgTable, text, serial, integer, boolean, timestamp, varchar, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === TABLE DEFINITIONS ===

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  // Replit Auth doesn't strictly require password column if using external providers,
  // but the template often includes it. We'll keep it simple.
  createdAt: timestamp("created_at").defaultNow(),
});

export const exercises = pgTable("exercises", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  videoUrl: text("video_url"),
  category: text("category").notNull(), // kettlebell, dumbbell, calisthenic, yoga, tai_chi
  isCustom: boolean("is_custom").default(false),
  userId: integer("user_id").references(() => users.id), // Null for system exercises
});

export const workouts = pgTable("workouts", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  userId: integer("user_id").references(() => users.id).notNull(),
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

export const usersRelations = relations(users, ({ many }) => ({
  workouts: many(workouts),
  customExercises: many(exercises),
}));

export const exercisesRelations = relations(exercises, ({ one }) => ({
  author: one(users, {
    fields: [exercises.userId],
    references: [users.id],
  }),
}));

export const workoutsRelations = relations(workouts, ({ one, many }) => ({
  author: one(users, {
    fields: [workouts.userId],
    references: [users.id],
  }),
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

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertExerciseSchema = createInsertSchema(exercises).omit({ id: true });
export const insertWorkoutSchema = createInsertSchema(workouts).omit({ id: true, createdAt: true });
export const insertWorkoutSetSchema = createInsertSchema(workoutSets).omit({ id: true });
export const insertSetExerciseSchema = createInsertSchema(setExercises).omit({ id: true });

// === EXPLICIT TYPES ===

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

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
