import { useState } from "react";
import { useListInterviews, useCreateInterview, useUpdateInterview, useDeleteInterview, useListApplications, getListInterviewsQueryKey } from "@workspace/api-client-react";
import type { Interview, InterviewInput } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Calendar, Trash2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO, isPast } from "date-fns";

const TYPES = ["Phone", "Technical", "HR", "Onsite", "Final", "Behavioral", "System Design"];
const STATUSES = ["Scheduled", "Completed", "Cancelled", "Rescheduled"];
const TYPE_COLORS: Record<string, string> = {
  Phone: "bg-blue-500/10 text-blue-600",
  Technical: "bg-violet-500/10 text-violet-600",
  HR: "bg-emerald-500/10 text-emerald-600",
  Onsite: "bg-orange-500/10 text-orange-600",
  Final: "bg-red-500/10 text-red-600",
  Behavioral: "bg-teal-500/10 text-teal-600",
  "System Design": "bg-indigo-500/10 text-indigo-600",
};

const schema = z.object({
  applicationId: z.coerce.number().min(1, "Select an application"),
  type: z.string().min(1),
  scheduledAt: z.string().min(1, "Date/time required"),
  duration: z.coerce.number().optional(),
  location: z.string().optional(),
  interviewerName: z.string().optional(),
  notes: z.string().optional(),
  feedback: z.string().optional(),
  status: z.string().min(1),
});
type FormData = z.infer<typeof schema>;

function InterviewForm({ interview, onClose }: { interview?: Interview | null; onClose: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const create = useCreateInterview();
  const update = useUpdateInterview();
  const { data: apps } = useListApplications();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      applicationId: interview?.applicationId ?? 0,
      type: interview?.type ?? "Phone",
      scheduledAt: interview?.scheduledAt ? (interview.scheduledAt as string).substring(0, 16) : "",
      duration: interview?.duration ?? undefined,
      location: interview?.location ?? "",
      interviewerName: interview?.interviewerName ?? "",
      notes: interview?.notes ?? "",
      feedback: interview?.feedback ?? "",
      status: interview?.status ?? "Scheduled",
    },
  });

  const onSubmit = (data: FormData) => {
    const payload: InterviewInput = {
      applicationId: data.applicationId,
      type: data.type,
      scheduledAt: new Date(data.scheduledAt).toISOString(),
      status: data.status,
      duration: data.duration,
      location: data.location || undefined,
      interviewerName: data.interviewerName || undefined,
      notes: data.notes || undefined,
      feedback: data.feedback || undefined,
    };
    if (interview) {
      update.mutate({ id: interview.id, data: payload }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListInterviewsQueryKey() }); toast({ title: "Interview updated" }); onClose(); },
      });
    } else {
      create.mutate({ data: payload }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListInterviewsQueryKey() }); toast({ title: "Interview scheduled" }); onClose(); },
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="applicationId" render={({ field }) => (
          <FormItem><FormLabel>Application</FormLabel>
            <Select onValueChange={(v) => field.onChange(parseInt(v))} defaultValue={field.value ? String(field.value) : ""}>
              <FormControl><SelectTrigger><SelectValue placeholder="Select application" /></SelectTrigger></FormControl>
              <SelectContent>{(apps ?? []).map((a) => <SelectItem key={a.id} value={String(a.id)}>{a.company} — {a.role}</SelectItem>)}</SelectContent>
            </Select>
          <FormMessage /></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="type" render={({ field }) => (
            <FormItem><FormLabel>Type</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>{TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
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
          <FormField control={form.control} name="scheduledAt" render={({ field }) => (
            <FormItem><FormLabel>Date & Time</FormLabel><FormControl><Input type="datetime-local" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="duration" render={({ field }) => (
            <FormItem><FormLabel>Duration (min)</FormLabel><FormControl><Input type="number" placeholder="60" {...field} /></FormControl></FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="location" render={({ field }) => (
            <FormItem><FormLabel>Location</FormLabel><FormControl><Input placeholder="Google Meet" {...field} /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="interviewerName" render={({ field }) => (
            <FormItem><FormLabel>Interviewer</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem><FormLabel>Notes</FormLabel><FormControl><Textarea rows={2} {...field} /></FormControl></FormItem>
        )} />
        <FormField control={form.control} name="feedback" render={({ field }) => (
          <FormItem><FormLabel>Feedback</FormLabel><FormControl><Textarea rows={2} {...field} /></FormControl></FormItem>
        )} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" data-testid="button-submit-interview" disabled={create.isPending || update.isPending}>
            {interview ? "Update" : "Schedule"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export default function Interviews() {
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editInterview, setEditInterview] = useState<Interview | null>(null);
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: interviews, isLoading } = useListInterviews();
  const deleteInterview = useDeleteInterview();

  const now = new Date();
  const upcoming = (interviews ?? []).filter((i) => !isPast(parseISO(i.scheduledAt as string)));
  const past = (interviews ?? []).filter((i) => isPast(parseISO(i.scheduledAt as string)));
  const displayed = tab === "upcoming" ? upcoming : past;

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Interviews</h1>
          <p className="text-muted-foreground text-sm">{upcoming.length} upcoming, {past.length} past</p>
        </div>
        <Button onClick={() => { setEditInterview(null); setDialogOpen(true); }}>
          <Plus className="w-4 h-4 mr-1" /> Schedule Interview
        </Button>
      </div>

      <div className="flex gap-2">
        {(["upcoming", "past"] as const).map((t) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${tab === t ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}>
            {t === "upcoming" ? `Upcoming (${upcoming.length})` : `Past (${past.length})`}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 w-full rounded-xl" />)}</div>
      ) : displayed.length === 0 ? (
        <div className="py-16 flex flex-col items-center text-muted-foreground gap-3">
          <Calendar className="w-10 h-10 opacity-20" />
          <p className="font-medium">No {tab} interviews</p>
        </div>
      ) : (
        <div className="space-y-3">
          {displayed.map((interview) => (
            <Card key={interview.id} data-testid={`card-interview-${interview.id}`}>
              <CardContent className="p-4">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Calendar className="w-5 h-5 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${TYPE_COLORS[interview.type] ?? "bg-muted text-muted-foreground"}`}>{interview.type}</span>
                      {interview.company && <span className="text-sm font-medium">{interview.company}</span>}
                      {interview.role && <span className="text-xs text-muted-foreground">{interview.role}</span>}
                    </div>
                    <p className="text-sm mt-1 font-medium">{format(parseISO(interview.scheduledAt as string), "EEEE, MMM d, yyyy")} at {format(parseISO(interview.scheduledAt as string), "h:mm a")}</p>
                    <div className="flex flex-wrap gap-3 mt-1 text-xs text-muted-foreground">
                      {interview.duration && <span>{interview.duration} min</span>}
                      {interview.location && <span>{interview.location}</span>}
                      {interview.interviewerName && <span>with {interview.interviewerName}</span>}
                    </div>
                    {interview.notes && <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{interview.notes}</p>}
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <Badge variant="outline" className="text-xs">{interview.status}</Badge>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditInterview(interview); setDialogOpen(true); }}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => { deleteInterview.mutate({ id: interview.id }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListInterviewsQueryKey() }); toast({ title: "Interview deleted" }); } }); }}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editInterview ? "Edit Interview" : "Schedule Interview"}</DialogTitle></DialogHeader>
          <InterviewForm interview={editInterview} onClose={() => setDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
