import { useState } from "react";
import { Layout } from "@/components/Layout";
import { useExercises, useCreateExercise } from "@/hooks/use-exercises";
import { ExerciseCard } from "@/components/ExerciseCard";
import { Search, Filter, Plus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertExerciseSchema } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import type { InsertExercise } from "@shared/schema";

const categories = ["All", "kettlebell", "dumbbell", "calisthenic", "yoga", "tai_chi"];

export default function ExercisesPage() {
  const { data: exercises, isLoading } = useExercises();
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  
  const createMutation = useCreateExercise();
  const { toast } = useToast();

  const form = useForm<InsertExercise>({
    resolver: zodResolver(insertExerciseSchema),
    defaultValues: {
      name: "",
      description: "",
      videoUrl: "",
      category: "calisthenic",
      isCustom: true
    }
  });

  const onSubmit = (data: InsertExercise) => {
    createMutation.mutate(data, {
      onSuccess: () => {
        setIsDialogOpen(false);
        form.reset();
        toast({ title: "Exercise created", description: `${data.name} has been added.` });
      },
      onError: (err) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      }
    });
  };

  const filteredExercises = exercises?.filter(ex => {
    const matchesCategory = filter === "All" || ex.category === filter;
    const matchesSearch = ex.name.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-display font-bold">Exercises</h1>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button size="icon" className="rounded-full shadow-lg shadow-primary/25">
                <Plus className="w-5 h-5" />
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md bg-card border-white/10">
              <DialogHeader>
                <DialogTitle>Add Custom Exercise</DialogTitle>
              </DialogHeader>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input {...form.register("name")} placeholder="e.g. Burpees" className="bg-background" />
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select onValueChange={(val) => form.setValue("category", val)} defaultValue="calisthenic">
                    <SelectTrigger className="bg-background">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.filter(c => c !== "All").map(c => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Input {...form.register("description")} placeholder="Optional description" className="bg-background" />
                </div>
                <div className="space-y-2">
                  <Label>Video URL</Label>
                  <Input {...form.register("videoUrl")} placeholder="YouTube link (optional)" className="bg-background" />
                </div>
                <Button type="submit" className="w-full" disabled={createMutation.isPending}>
                  {createMutation.isPending ? "Creating..." : "Create Exercise"}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex flex-col gap-4 sticky top-20 z-30 bg-background/95 backdrop-blur py-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="Search exercises..." 
              className="pl-9 bg-card border-white/5 focus:border-primary/50 transition-colors"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          
          <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar mask-gradient-right">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={`
                  px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200
                  ${filter === cat 
                    ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 scale-105" 
                    : "bg-card border border-white/5 text-muted-foreground hover:bg-white/5"}
                `}
              >
                {cat.charAt(0).toUpperCase() + cat.slice(1).replace("_", " ")}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-32 bg-card/50 rounded-2xl animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredExercises?.map((exercise) => (
              <ExerciseCard key={exercise.id} exercise={exercise} />
            ))}
            {filteredExercises?.length === 0 && (
              <div className="col-span-full text-center py-12 text-muted-foreground">
                No exercises found matching your criteria.
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
