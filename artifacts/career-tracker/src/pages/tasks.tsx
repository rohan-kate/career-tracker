import { useState } from "react";
import { useListTasks, useCreateTask, useUpdateTask, useDeleteTask, useToggleTask, getListTasksQueryKey } from "@workspace/api-client-react";
import type { Task, TaskInput } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, CheckSquare, Trash2, Pencil, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { format, addDays, subDays, parseISO } from "date-fns";
import { cn } from "@/lib/utils";

const PRIORITIES = ["High", "Medium", "Low"];
const CATEGORIES = ["Interview Prep", "Applications", "Learning", "Follow-up", "Networking", "Job Search", "Other"];
const PRIORITY_COLORS: Record<string, string> = {
  High: "bg-red-500/10 text-red-600 border-red-500/20",
  Medium: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  Low: "bg-gray-500/10 text-gray-600 border-gray-500/20",
};

const schema = z.object({
  title: z.string().min(1, "Title is required"),
  priority: z.string().min(1),
  dueDate: z.string().min(1),
  category: z.string().optional(),
  notes: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

function TaskFormContent({ task, selectedDate, onClose }: { task?: Task | null; selectedDate: string; onClose: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const create = useCreateTask();
  const update = useUpdateTask();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: task?.title ?? "",
      priority: task?.priority ?? "Medium",
      dueDate: task?.dueDate ?? selectedDate,
      category: task?.category ?? "",
      notes: task?.notes ?? "",
    },
  });

  const onSubmit = (data: FormData) => {
    const payload: TaskInput = { title: data.title, priority: data.priority, dueDate: data.dueDate, category: data.category || undefined, notes: data.notes || undefined };
    if (task) {
      update.mutate({ id: task.id, data: payload }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListTasksQueryKey() }); toast({ title: "Task updated" }); onClose(); },
      });
    } else {
      create.mutate({ data: payload }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListTasksQueryKey() }); toast({ title: "Task added" }); onClose(); },
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="title" render={({ field }) => (
          <FormItem><FormLabel>Task</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="priority" render={({ field }) => (
            <FormItem><FormLabel>Priority</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>{PRIORITIES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            <FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="dueDate" render={({ field }) => (
            <FormItem><FormLabel>Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="category" render={({ field }) => (
          <FormItem><FormLabel>Category</FormLabel>
            <Select onValueChange={field.onChange} defaultValue={field.value}>
              <FormControl><SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger></FormControl>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
          </FormItem>
        )} />
        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem><FormLabel>Notes</FormLabel><FormControl><Textarea rows={2} {...field} /></FormControl></FormItem>
        )} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={create.isPending || update.isPending}>{task ? "Update" : "Add Task"}</Button>
        </div>
      </form>
    </Form>
  );
}

export default function Tasks() {
  const today = new Date().toISOString().split("T")[0];
  const [selectedDate, setSelectedDate] = useState(today);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: tasks, isLoading } = useListTasks({ date: selectedDate });
  const deleteTask = useDeleteTask();
  const toggleTask = useToggleTask();

  const completed = (tasks ?? []).filter((t) => t.completed).length;
  const total = tasks?.length ?? 0;

  const navigate = (dir: 1 | -1) => {
    const d = parseISO(selectedDate);
    setSelectedDate((dir === 1 ? addDays : subDays)(d, 1).toISOString().split("T")[0]);
  };

  return (
    <div className="p-6 space-y-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Daily Tasks</h1>
          <p className="text-muted-foreground text-sm">{completed}/{total} completed today</p>
        </div>
        <Button onClick={() => { setEditTask(null); setDialogOpen(true); }}>
          <Plus className="w-4 h-4 mr-1" /> Add Task
        </Button>
      </div>

      {/* Date navigation */}
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" onClick={() => navigate(-1)}><ChevronLeft className="w-4 h-4" /></Button>
        <Input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="w-40 text-center" />
        <Button variant="outline" size="icon" onClick={() => navigate(1)}><ChevronRight className="w-4 h-4" /></Button>
        {selectedDate !== today && (
          <Button variant="ghost" size="sm" onClick={() => setSelectedDate(today)}>Today</Button>
        )}
        {total > 0 && (
          <div className="flex-1">
            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${total > 0 ? (completed / total) * 100 : 0}%` }} />
            </div>
          </div>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
      ) : !tasks?.length ? (
        <div className="py-16 flex flex-col items-center text-muted-foreground gap-3">
          <CheckSquare className="w-10 h-10 opacity-20" />
          <p className="font-medium">No tasks for {format(parseISO(selectedDate), "MMM d")}</p>
          <Button onClick={() => setDialogOpen(true)}><Plus className="w-4 h-4 mr-1" /> Add Task</Button>
        </div>
      ) : (
        <div className="space-y-2">
          {tasks.sort((a, b) => {
            const pOrder = { High: 0, Medium: 1, Low: 2 };
            return (pOrder[a.priority as keyof typeof pOrder] ?? 1) - (pOrder[b.priority as keyof typeof pOrder] ?? 1);
          }).map((task) => (
            <Card
              key={task.id}
              data-testid={`card-task-${task.id}`}
              className={cn("transition-all", task.completed && "opacity-60")}
            >
              <CardContent className="p-3">
                <div className="flex items-center gap-3">
                  <button
                    data-testid={`toggle-task-${task.id}`}
                    onClick={() => { toggleTask.mutate({ id: task.id }, { onSuccess: () => qc.invalidateQueries({ queryKey: getListTasksQueryKey() }) }); }}
                    className={cn(
                      "w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors",
                      task.completed ? "bg-primary border-primary" : "border-muted-foreground hover:border-primary"
                    )}
                  >
                    {task.completed && <Check className="w-3 h-3 text-primary-foreground" />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p className={cn("text-sm font-medium", task.completed && "line-through text-muted-foreground")}>{task.title}</p>
                    <div className="flex flex-wrap gap-2 mt-0.5">
                      <span className={`text-xs px-1.5 py-0.5 rounded border font-medium ${PRIORITY_COLORS[task.priority] ?? ""}`}>{task.priority}</span>
                      {task.category && <span className="text-xs text-muted-foreground">{task.category}</span>}
                    </div>
                  </div>
                  <div className="flex gap-1 flex-shrink-0">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditTask(task); setDialogOpen(true); }}><Pencil className="w-3 h-3" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => { deleteTask.mutate({ id: task.id }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListTasksQueryKey() }); toast({ title: "Task deleted" }); } }); }}><Trash2 className="w-3 h-3" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editTask ? "Edit Task" : "Add Task"}</DialogTitle></DialogHeader>
          <TaskFormContent task={editTask} selectedDate={selectedDate} onClose={() => setDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
