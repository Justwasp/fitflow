import { 
  exercises, workouts, workoutSets, setExercises,
  type Exercise, type InsertExercise,
  type Workout, type InsertWorkout,
  type WorkoutSet, type InsertWorkoutSet,
  type SetExercise, type InsertSetExercise,
  type WorkoutWithDetails
} from "@shared/schema";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  // Exercises
  getExercises(): Promise<Exercise[]>;
  createExercise(exercise: InsertExercise): Promise<Exercise>;

  // Workouts
  getWorkouts(): Promise<Workout[]>;
  getWorkoutsByUser(userId: string): Promise<Workout[]>;
  getWorkout(id: number): Promise<WorkoutWithDetails | undefined>;
  createWorkout(workout: InsertWorkout, sets: {
    rounds: number;
    order: number;
    exercises: {
      exerciseId: number;
      order: number;
      type: "reps" | "time";
      value: number;
      restSeconds: number;
    }[];
  }[]): Promise<Workout>;
  updateWorkout(id: number, workout: Partial<InsertWorkout>, sets?: {
    rounds: number;
    order: number;
    exercises: {
      exerciseId: number;
      order: number;
      type: "reps" | "time";
      value: number;
      restSeconds: number;
    }[];
  }[]): Promise<Workout>;
}

export class DatabaseStorage implements IStorage {
  async getExercises(): Promise<Exercise[]> {
    return await db.select().from(exercises);
  }

  async createExercise(exercise: InsertExercise): Promise<Exercise> {
    const [newExercise] = await db.insert(exercises).values(exercise).returning();
    return newExercise;
  }

  async getWorkouts(): Promise<Workout[]> {
    return await db.select().from(workouts).orderBy(desc(workouts.createdAt));
  }

  async getWorkoutsByUser(userId: string): Promise<Workout[]> {
    return await db.select().from(workouts)
      .where(eq(workouts.userId, userId))
      .orderBy(desc(workouts.createdAt));
  }

  async getWorkout(id: number): Promise<WorkoutWithDetails | undefined> {
    const [workout] = await db.select().from(workouts).where(eq(workouts.id, id));
    
    if (!workout) return undefined;

    const sets = await db.select().from(workoutSets)
      .where(eq(workoutSets.workoutId, id))
      .orderBy(workoutSets.order);

    const setsWithExercises = await Promise.all(sets.map(async (set) => {
      const setExs = await db.select().from(setExercises)
        .where(eq(setExercises.workoutSetId, set.id))
        .orderBy(setExercises.order);
      
      const setExsWithDetails = await Promise.all(setExs.map(async (se) => {
        const [exercise] = await db.select().from(exercises).where(eq(exercises.id, se.exerciseId));
        return { ...se, exercise };
      }));

      return { ...set, exercises: setExsWithDetails };
    }));

    return { ...workout, sets: setsWithExercises };
  }

  async createWorkout(
    workout: InsertWorkout, 
    setsData: {
      rounds: number;
      order: number;
      exercises: {
        exerciseId: number;
        order: number;
        type: "reps" | "time";
        value: number;
        restSeconds: number;
      }[];
    }[]
  ): Promise<Workout> {
    return await db.transaction(async (tx) => {
      const [newWorkout] = await tx.insert(workouts).values(workout).returning();

      for (const set of setsData) {
        const [newSet] = await tx.insert(workoutSets).values({
          workoutId: newWorkout.id,
          rounds: set.rounds,
          order: set.order
        }).returning();

        for (const ex of set.exercises) {
          await tx.insert(setExercises).values({
            workoutSetId: newSet.id,
            exerciseId: ex.exerciseId,
            order: ex.order,
            type: ex.type,
            value: ex.value,
            restSeconds: ex.restSeconds
          });
        }
      }

      return newWorkout;
    });
  }

  async updateWorkout(
    id: number, 
    workout: Partial<InsertWorkout>,
    setsData?: {
      rounds: number;
      order: number;
      exercises: {
        exerciseId: number;
        order: number;
        type: "reps" | "time";
        value: number;
        restSeconds: number;
      }[];
    }[]
  ): Promise<Workout> {
    return await db.transaction(async (tx) => {
      const [updatedWorkout] = await tx.update(workouts)
        .set(workout)
        .where(eq(workouts.id, id))
        .returning();

      if (setsData) {
        await tx.delete(workoutSets).where(eq(workoutSets.workoutId, id));

        for (const set of setsData) {
          const [newSet] = await tx.insert(workoutSets).values({
            workoutId: id,
            rounds: set.rounds,
            order: set.order
          }).returning();

          for (const ex of set.exercises) {
            await tx.insert(setExercises).values({
              workoutSetId: newSet.id,
              exerciseId: ex.exerciseId,
              order: ex.order,
              type: ex.type,
              value: ex.value,
              restSeconds: ex.restSeconds
            });
          }
        }
      }

      return updatedWorkout;
    });
  }
}

export const storage = new DatabaseStorage();
