import { useState } from "react";
import { useListGoals, useCreateGoal, useUpdateGoal, useDeleteGoal, getListGoalsQueryKey } from "@workspace/api-client-react";
import type { Goal, GoalInput } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Target, Trash2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO } from "date-fns";

const CATEGORIES = ["Career", "Learning", "Technical", "Certification", "Projects", "Networking", "Other"];
const STATUSES = ["Active", "Completed", "Paused", "Abandoned"];
const STATUS_COLORS: Record<string, string> = {
  Active: "bg-blue-500/10 text-blue-600",
  Completed: "bg-emerald-500/10 text-emerald-600",
  Paused: "bg-amber-500/10 text-amber-600",
  Abandoned: "bg-gray-500/10 text-gray-600",
};

const schema = z.object({
  title: z.string().min(1, "Title is required"),
  description: z.string().optional(),
  category: z.string().min(1),
  status: z.string().min(1),
  targetDate: z.string().optional(),
  progress: z.coerce.number().min(0).max(100),
});
type FormData = z.infer<typeof schema>;

function GoalForm({ goal, onClose }: { goal?: Goal | null; onClose: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const create = useCreateGoal();
  const update = useUpdateGoal();
  const [progress, setProgress] = useState(goal?.progress ?? 0);

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: goal?.title ?? "",
      description: goal?.description ?? "",
      category: goal?.category ?? "Career",
      status: goal?.status ?? "Active",
      targetDate: goal?.targetDate ?? "",
      progress: goal?.progress ?? 0,
    },
  });

  const onSubmit = (data: FormData) => {
    const payload: GoalInput = { ...data, targetDate: data.targetDate || undefined, description: data.description || undefined };
    if (goal) {
      update.mutate({ id: goal.id, data: payload }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListGoalsQueryKey() }); toast({ title: "Goal updated" }); onClose(); },
      });
    } else {
      create.mutate({ data: payload }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListGoalsQueryKey() }); toast({ title: "Goal created" }); onClose(); },
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="title" render={({ field }) => (
          <FormItem><FormLabel>Goal Title</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="description" render={({ field }) => (
          <FormItem><FormLabel>Description</FormLabel><FormControl><Textarea rows={2} {...field} /></FormControl></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="category" render={({ field }) => (
            <FormItem><FormLabel>Category</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            <FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="status" render={({ field }) => (
            <FormItem><FormLabel>Status</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            <FormMessage /></FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="targetDate" render={({ field }) => (
            <FormItem><FormLabel>Target Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="progress" render={({ field }) => (
            <FormItem>
              <FormLabel>Progress: {field.value}%</FormLabel>
              <FormControl>
                <Slider min={0} max={100} step={5} value={[field.value ?? 0]} onValueChange={([v]) => { field.onChange(v); setProgress(v); }} />
              </FormControl>
            </FormItem>
          )} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={create.isPending || update.isPending}>{goal ? "Update" : "Create Goal"}</Button>
        </div>
      </form>
    </Form>
  );
}

export default function Goals() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editGoal, setEditGoal] = useState<Goal | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: goals, isLoading } = useListGoals();
  const deleteGoal = useDeleteGoal();

  const filtered = statusFilter === "all" ? (goals ?? []) : (goals ?? []).filter((g) => g.status === statusFilter);

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Career Goals</h1>
          <p className="text-muted-foreground text-sm">{(goals ?? []).filter((g) => g.status === "Active").length} active goals</p>
        </div>
        <Button onClick={() => { setEditGoal(null); setDialogOpen(true); }}>
          <Plus className="w-4 h-4 mr-1" /> Add Goal
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {["all", ...STATUSES].map((s) => (
          <button key={s} onClick={() => setStatusFilter(s)} className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${statusFilter === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}>
            {s === "all" ? "All" : s}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-4">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="py-16 flex flex-col items-center text-muted-foreground gap-3">
          <Target className="w-10 h-10 opacity-20" />
          <p className="font-medium">No goals yet</p>
          <Button onClick={() => setDialogOpen(true)}><Plus className="w-4 h-4 mr-1" /> Add Goal</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((goal) => (
            <Card key={goal.id} data-testid={`card-goal-${goal.id}`} className="group hover:shadow-sm transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-sm">{goal.title}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[goal.status] ?? ""}`}>{goal.status}</span>
                      <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{goal.category}</span>
                    </div>
                    {goal.description && <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{goal.description}</p>}
                    <div className="mt-3 space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">Progress</span>
                        <span className="font-mono font-medium">{goal.progress}%</span>
                      </div>
                      <div className="h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${goal.progress}%` }} />
                      </div>
                    </div>
                    {goal.targetDate && <p className="text-xs text-muted-foreground mt-2">Target: {format(parseISO(goal.targetDate), "MMM d, yyyy")}</p>}
                  </div>
                  <div className="flex gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditGoal(goal); setDialogOpen(true); }}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => { deleteGoal.mutate({ id: goal.id }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListGoalsQueryKey() }); toast({ title: "Goal deleted" }); } }); }}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editGoal ? "Edit Goal" : "Add Goal"}</DialogTitle></DialogHeader>
          <GoalForm goal={editGoal} onClose={() => setDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
