import { useState, useEffect } from "react";
import { Layout } from "@/components/Layout";
import { useExercises } from "@/hooks/use-exercises";
import { useCreateWorkout, useWorkout, useUpdateWorkout } from "@/hooks/use-workouts";
import { useLocation, useParams } from "wouter";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { createWorkoutInput } from "@shared/routes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Trash2, GripVertical, Save, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import type { z } from "zod";

type WorkoutFormValues = z.infer<typeof createWorkoutInput>;

export default function WorkoutBuilder() {
  const [, setLocation] = useLocation();
  const params = useParams();
  const workoutId = params?.id ? Number(params.id) : null;
  const { data: exercises } = useExercises();
  const { data: existingWorkout, isLoading: isLoadingWorkout } = useWorkout(workoutId || 0);
  const createWorkout = useCreateWorkout();
  const updateWorkout = useUpdateWorkout(workoutId || 0);
  const { toast } = useToast();
  const [isEditing] = useState(!!workoutId);

  const form = useForm<WorkoutFormValues>({
    resolver: zodResolver(createWorkoutInput),
    defaultValues: {
      name: "",
      description: "",
      isPublic: false,
      sets: [
        {
          rounds: 1,
          order: 1,
          exercises: []
        }
      ]
    }
  });

  useEffect(() => {
    if (existingWorkout && workoutId) {
      form.reset({
        name: existingWorkout.name,
        description: existingWorkout.description || "",
        isPublic: existingWorkout.isPublic,
        sets: existingWorkout.sets?.map((set) => ({
          rounds: set.rounds,
          order: set.order,
          exercises: set.exercises?.map((ex) => ({
            exerciseId: ex.exerciseId,
            order: ex.order,
            type: ex.type as "reps" | "time",
            value: ex.value,
            restSeconds: ex.restSeconds
          })) || []
        })) || [{ rounds: 1, order: 1, exercises: [] }]
      });
    }
  }, [existingWorkout, workoutId, form]);

  const { fields: setFields, append: appendSet, remove: removeSet } = useFieldArray({
    control: form.control,
    name: "sets"
  });

  const onSubmit = (data: WorkoutFormValues) => {
    console.log("Form submitted with data:", data);
    
    if (isEditing && workoutId) {
      updateWorkout.mutate(data, {
        onSuccess: () => {
          console.log("Workout updated successfully");
          toast({ 
            title: "Success!", 
            description: "Your workout has been updated. Redirecting...",
            duration: 2000
          });
          setTimeout(() => {
            setLocation("/");
          }, 500);
        },
        onError: (err: any) => {
          console.error("Error updating workout:", err);
          const errorMessage = err?.message || "Failed to update workout";
          toast({ 
            title: "Error", 
            description: errorMessage, 
            variant: "destructive",
            duration: 3000
          });
        }
      });
    } else {
      createWorkout.mutate(data, {
        onSuccess: () => {
          console.log("Workout created successfully");
          toast({ 
            title: "Success!", 
            description: "Your workout has been saved. Redirecting...",
            duration: 2000
          });
          setTimeout(() => {
            setLocation("/");
          }, 500);
        },
        onError: (err: any) => {
          console.error("Error saving workout:", err);
          const errorMessage = err?.message || "Failed to save workout";
          toast({ 
            title: "Error", 
            description: errorMessage, 
            variant: "destructive",
            duration: 3000
          });
        }
      });
    }
  };

  // Helper to add exercise to a specific set
  const addExerciseToSet = (setIndex: number) => {
    const currentSets = form.getValues("sets");
    const newExercise = {
      exerciseId: exercises?.[0]?.id || 0, // Default to first available
      order: currentSets[setIndex].exercises.length + 1,
      type: "reps" as const,
      value: 10,
      restSeconds: 30
    };
    
    // We need to manually update this nested array since useFieldArray is only for top level sets here
    // In a production app, we might make a recursive component, but this is fine for now
    const updatedSets = [...currentSets];
    updatedSets[setIndex].exercises.push(newExercise);
    form.setValue("sets", updatedSets);
  };

  const removeExerciseFromSet = (setIndex: number, exerciseIndex: number) => {
    const currentSets = form.getValues("sets");
    const updatedSets = [...currentSets];
    updatedSets[setIndex].exercises.splice(exerciseIndex, 1);
    form.setValue("sets", updatedSets);
  };

  if (isEditing && isLoadingWorkout) {
    return (
      <Layout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="space-y-6 pb-20">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => setLocation("/")} className="rounded-full">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <h1 className="text-3xl font-display font-bold">{isEditing ? "Edit Workout" : "New Workout"}</h1>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Workout Name <span className="text-destructive">*</span></Label>
              <Input {...form.register("name")} placeholder="e.g. Full Body Blast" className="text-lg font-medium bg-card border-white/5 h-12" data-testid="input-workout-name" />
              {form.formState.errors.name && <p className="text-destructive text-sm" data-testid="error-name">{form.formState.errors.name.message}</p>}
            </div>
            
            <div className="space-y-2">
              <Label>Description</Label>
              <Input {...form.register("description")} placeholder="Goal of this workout..." className="bg-card border-white/5" data-testid="input-workout-description" />
              {form.formState.errors.description && <p className="text-destructive text-sm" data-testid="error-description">{form.formState.errors.description.message}</p>}
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold">Workout Structure</h2>
              <Button type="button" variant="secondary" size="sm" onClick={() => appendSet({ rounds: 1, order: setFields.length + 1, exercises: [] })}>
                <Plus className="w-4 h-4 mr-1" /> Add Set
              </Button>
            </div>

            <AnimatePresence>
              {setFields.map((field, setIndex) => (
                <motion.div
                  key={field.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-card rounded-2xl border border-white/5 p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between mb-4 pb-4 border-b border-white/5">
                    <div className="flex items-center gap-3">
                      <div className="bg-primary/20 text-primary w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm">
                        {setIndex + 1}
                      </div>
                      <div className="flex items-center gap-2">
                        <Label className="whitespace-nowrap">Rounds:</Label>
                        <Input 
                          type="number" 
                          className="w-16 h-8 bg-background border-white/10"
                          {...form.register(`sets.${setIndex}.rounds`, { valueAsNumber: true, min: 1 })}
                        />
                      </div>
                    </div>
                    <Button type="button" variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10" onClick={() => removeSet(setIndex)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Exercises in this Set */}
                  <div className="space-y-3 pl-4 border-l-2 border-white/5">
                    <Controller
                      control={form.control}
                      name={`sets.${setIndex}.exercises`}
                      render={({ field: { value } }) => (
                        <>
                          {value.map((ex, exIndex) => (
                            <div key={exIndex} className="grid grid-cols-12 gap-2 items-end bg-background/50 p-3 rounded-xl border border-white/5">
                              <div className="col-span-12 mb-2">
                                <Label className="text-xs text-muted-foreground">Exercise</Label>
                                <Select 
                                  value={ex.exerciseId.toString()} 
                                  onValueChange={(val) => {
                                    const newSets = [...form.getValues("sets")];
                                    newSets[setIndex].exercises[exIndex].exerciseId = parseInt(val);
                                    form.setValue("sets", newSets);
                                  }}
                                >
                                  <SelectTrigger className="bg-background h-9 border-white/10">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {exercises?.map(e => (
                                      <SelectItem key={e.id} value={e.id.toString()}>{e.name}</SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>

                              <div className="col-span-4">
                                <Label className="text-xs text-muted-foreground">Type</Label>
                                <Select 
                                  value={ex.type} 
                                  onValueChange={(val: "reps" | "time") => {
                                    const newSets = [...form.getValues("sets")];
                                    newSets[setIndex].exercises[exIndex].type = val;
                                    form.setValue("sets", newSets);
                                  }}
                                >
                                  <SelectTrigger className="bg-background h-8 text-xs border-white/10">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="reps">Reps</SelectItem>
                                    <SelectItem value="time">Time (s)</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>

                              <div className="col-span-3">
                                <Label className="text-xs text-muted-foreground">Val</Label>
                                <Input 
                                  type="number" 
                                  className="h-8 text-xs bg-background border-white/10"
                                  value={ex.value || ""}
                                  onChange={(e) => {
                                    const newSets = [...form.getValues("sets")];
                                    newSets[setIndex].exercises[exIndex].value = e.target.value ? parseInt(e.target.value) : 0;
                                    form.setValue("sets", newSets);
                                  }}
                                />
                              </div>

                              <div className="col-span-3">
                                <Label className="text-xs text-muted-foreground">Rest</Label>
                                <Input 
                                  type="number" 
                                  className="h-8 text-xs bg-background border-white/10"
                                  value={ex.restSeconds || ""}
                                  onChange={(e) => {
                                    const newSets = [...form.getValues("sets")];
                                    newSets[setIndex].exercises[exIndex].restSeconds = e.target.value ? parseInt(e.target.value) : 0;
                                    form.setValue("sets", newSets);
                                  }}
                                />
                              </div>

                              <div className="col-span-2 flex justify-end">
                                <Button 
                                  type="button" 
                                  variant="ghost" 
                                  size="icon" 
                                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                  onClick={() => removeExerciseFromSet(setIndex, exIndex)}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </>
                      )}
                    />

                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm" 
                      className="w-full border-dashed border-white/20 text-muted-foreground hover:text-primary hover:border-primary/50"
                      onClick={() => addExerciseToSet(setIndex)}
                    >
                      <Plus className="w-3 h-3 mr-1" /> Add Exercise
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          <div className="fixed bottom-20 left-0 right-0 p-4 bg-background/80 backdrop-blur-lg border-t border-white/10 z-40">
            <div className="w-full max-w-4xl mx-auto space-y-2">
              <Button 
                type="submit" 
                size="lg" 
                className="w-full rounded-xl shadow-lg shadow-primary/25 font-bold" 
                disabled={isEditing ? updateWorkout.isPending : createWorkout.isPending} 
                data-testid="button-save-workout"
              >
                {(isEditing ? updateWorkout.isPending : createWorkout.isPending) ? "Saving..." : (
                  <>
                    <Save className="w-4 h-4 mr-2" /> {isEditing ? "Update Workout" : "Save Workout"}
                  </>
                )}
              </Button>
              {(isEditing ? updateWorkout.isPending : createWorkout.isPending) && (
                <p className="text-xs text-center text-muted-foreground">{isEditing ? "Updating" : "Creating"} your workout...</p>
              )}
            </div>
          </div>
        </form>
      </div>
    </Layout>
  );
}
