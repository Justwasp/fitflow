import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { setupAuth, registerAuthRoutes } from "./replit_integrations/auth";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Auth Setup
  await setupAuth(app);
  registerAuthRoutes(app);

  // App Routes
  app.get(api.exercises.list.path, async (req, res) => {
    const exercises = await storage.getExercises();
    res.json(exercises);
  });

  app.post(api.exercises.create.path, async (req, res) => {
    try {
      const input = api.exercises.create.input.parse(req.body);
      const exercise = await storage.createExercise(input);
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

  app.get(api.workouts.list.path, async (req, res) => {
    const workouts = await storage.getWorkouts();
    res.json(workouts);
  });

  app.get(api.workouts.get.path, async (req, res) => {
    const workout = await storage.getWorkout(Number(req.params.id));
    if (!workout) {
      return res.status(404).json({ message: "Workout not found" });
    }
    res.json(workout);
  });

  app.post(api.workouts.create.path, async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    try {
      const input = api.workouts.create.input.parse(req.body);
      // Extract sets data from input and keep basic workout data
      const { sets, ...workoutData } = input;
      const workout = await storage.createWorkout(
        { ...workoutData, userId: (req.user as any).id }, // Ensure userId is from auth
        sets
      );
      res.status(201).json(workout);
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

  // Seed default exercises if none exist
  const existingExercises = await storage.getExercises();
  if (existingExercises.length === 0) {
    const defaultExercises = [
      { name: "Kettlebell Swing", category: "kettlebell", description: "Standard two-handed swing" },
      { name: "Goblet Squat", category: "kettlebell", description: "Squat holding kettlebell at chest" },
      { name: "Push Up", category: "calisthenic", description: "Standard push up" },
      { name: "Pull Up", category: "calisthenic", description: "Standard pull up" },
      { name: "Downward Dog", category: "yoga", description: "Resting inversion pose" },
      { name: "Tai Chi Opening", category: "tai_chi", description: "Opening movement" },
    ];
    
    for (const ex of defaultExercises) {
      await storage.createExercise({ ...ex, isCustom: false });
    }
  }

  return httpServer;
}
