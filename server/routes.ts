import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Auth Setup - MUST be before other routes
  await setupAuth(app);
  registerAuthRoutes(app);

  // App Routes
  app.get(api.exercises.list.path, async (req, res) => {
    const exercises = await storage.getExercises();
    res.json(exercises);
  });

  app.post(api.exercises.create.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.exercises.create.input.parse(req.body);
      const userId = (req.user as any).claims.sub;
      const exercise = await storage.createExercise({ ...input, userId });
      res.status(201).json(exercise);
    } catch (err) {
      if (err instanceof z.ZodError) {
        res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
        return;
      }
      throw err;
    }
  });

  app.get(api.workouts.list.path, isAuthenticated, async (req, res) => {
    const userId = (req.user as any).claims.sub;
    const workouts = await storage.getWorkoutsByUser(userId);
    res.json(workouts);
  });

  app.get(api.workouts.get.path, isAuthenticated, async (req, res) => {
    const workout = await storage.getWorkout(Number(req.params.id));
    if (!workout) {
      return res.status(404).json({ message: "Workout not found" });
    }
    res.json(workout);
  });

  app.post(api.workouts.create.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.workouts.create.input.parse(req.body);
      const { sets, ...workoutData } = input;
      const userId = (req.user as any).claims.sub;
      console.log("Creating workout for userId:", userId);
      const workout = await storage.createWorkout(
        { ...workoutData, userId },
        sets
      );
      res.status(201).json(workout);
    } catch (err) {
      console.error("Error creating workout:", err);
      if (err instanceof z.ZodError) {
        res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
        return;
      }
      throw err;
    }
  });

  app.patch(api.workouts.update.path, isAuthenticated, async (req, res) => {
    try {
      const workoutId = Number(req.params.id);
      const input = api.workouts.update.input.parse(req.body);
      const { sets, ...workoutData } = input;
      const userId = (req.user as any).claims.sub;
      
      const existingWorkout = await storage.getWorkout(workoutId);
      if (!existingWorkout || existingWorkout.userId !== userId) {
        return res.status(404).json({ message: "Workout not found" });
      }

      const workout = await storage.updateWorkout(workoutId, workoutData, sets);
      res.status(200).json(workout);
    } catch (err) {
      console.error("Error updating workout:", err);
      if (err instanceof z.ZodError) {
        res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
        return;
      }
      throw err;
    }
  });

  // Seed default exercises if none exist
  const existingExercises = await storage.getExercises();
  if (existingExercises.length === 0) {
    const defaultExercises = [
      { name: "Kettlebell Swing", category: "kettlebell", description: "Standard two-handed swing", userId: null },
      { name: "Goblet Squat", category: "kettlebell", description: "Squat holding kettlebell at chest", userId: null },
      { name: "Push Up", category: "calisthenic", description: "Standard push up", userId: null },
      { name: "Pull Up", category: "calisthenic", description: "Standard pull up", userId: null },
      { name: "Downward Dog", category: "yoga", description: "Resting inversion pose", userId: null },
      { name: "Tai Chi Opening", category: "tai_chi", description: "Opening movement", userId: null },
      { name: "Dumbbell Curl", category: "dumbbell", description: "Bicep curl with dumbbell", userId: null },
    ];
    
    for (const ex of defaultExercises) {
      await storage.createExercise({ ...ex, isCustom: false } as any);
    }
  }

  return httpServer;
}
