import { z } from 'zod';
import { 
  insertExerciseSchema, 
  insertWorkoutSchema, 
  exercises, 
  workouts,
  workoutSets,
  setExercises
} from './schema';

export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
};

// Client-side schema for creating workouts (userId will be added by backend)
export const clientWorkoutCreateSchema = z.object({
  name: z.string().min(1, "Workout name is required"),
  description: z.string().optional().default(""),
  isPublic: z.boolean().default(false),
});

// Input schema for creating a full workout with sets and exercises
export const createWorkoutInput = clientWorkoutCreateSchema.extend({
  sets: z.array(z.object({
    rounds: z.number().min(1),
    order: z.number(),
    exercises: z.array(z.object({
      exerciseId: z.number(),
      order: z.number(),
      type: z.enum(["reps", "time"]),
      value: z.number(),
      restSeconds: z.number().default(0)
    }))
  }))
});

export const api = {
  exercises: {
    list: {
      method: 'GET' as const,
      path: '/api/exercises',
      responses: {
        200: z.array(z.custom<typeof exercises.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/exercises',
      input: insertExerciseSchema,
      responses: {
        201: z.custom<typeof exercises.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
  },
  workouts: {
    list: {
      method: 'GET' as const,
      path: '/api/workouts',
      responses: {
        200: z.array(z.custom<typeof workouts.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/workouts/:id',
      responses: {
        200: z.any(), // Complex type return
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/workouts',
      input: createWorkoutInput,
      responses: {
        201: z.custom<typeof workouts.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/workouts/:id',
      input: createWorkoutInput,
      responses: {
        200: z.custom<typeof workouts.$inferSelect>(),
        404: errorSchemas.notFound,
        400: errorSchemas.validation,
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
