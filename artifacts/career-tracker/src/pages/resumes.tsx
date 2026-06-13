import { useState } from "react";
import { useListResumes, useCreateResume, useUpdateResume, useDeleteResume, getListResumesQueryKey } from "@workspace/api-client-react";
import type { Resume, ResumeInput } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, FileText, Trash2, Pencil, ExternalLink, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO } from "date-fns";

const STATUSES = ["Active", "Draft", "Archived"];
const STATUS_COLORS: Record<string, string> = {
  Active: "bg-emerald-500/10 text-emerald-600",
  Draft: "bg-amber-500/10 text-amber-600",
  Archived: "bg-gray-500/10 text-gray-600",
};

const schema = z.object({
  versionName: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  fileUrl: z.string().optional(),
  status: z.string().min(1),
  targetRole: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

function ResumeFormContent({ resume, onClose }: { resume?: Resume | null; onClose: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const create = useCreateResume();
  const update = useUpdateResume();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      versionName: resume?.versionName ?? "",
      description: resume?.description ?? "",
      fileUrl: resume?.fileUrl ?? "",
      status: resume?.status ?? "Draft",
      targetRole: resume?.targetRole ?? "",
    },
  });

  const onSubmit = (data: FormData) => {
    const payload: ResumeInput = {
      versionName: data.versionName, status: data.status,
      description: data.description || undefined, fileUrl: data.fileUrl || undefined,
      targetRole: data.targetRole || undefined,
    };
    if (resume) {
      update.mutate({ id: resume.id, data: payload }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListResumesQueryKey() }); toast({ title: "Resume updated" }); onClose(); },
      });
    } else {
      create.mutate({ data: payload }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListResumesQueryKey() }); toast({ title: "Resume added" }); onClose(); },
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="versionName" render={({ field }) => (
          <FormItem><FormLabel>Version Name</FormLabel><FormControl><Input placeholder="Senior Engineer v3" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="status" render={({ field }) => (
            <FormItem><FormLabel>Status</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            <FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="targetRole" render={({ field }) => (
            <FormItem><FormLabel>Target Role</FormLabel><FormControl><Input placeholder="Staff Engineer" {...field} /></FormControl></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="fileUrl" render={({ field }) => (
          <FormItem><FormLabel>File URL</FormLabel><FormControl><Input placeholder="https://drive.google.com/..." {...field} /></FormControl></FormItem>
        )} />
        <FormField control={form.control} name="description" render={({ field }) => (
          <FormItem><FormLabel>Description</FormLabel><FormControl><Textarea rows={2} {...field} /></FormControl></FormItem>
        )} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={create.isPending || update.isPending}>{resume ? "Update" : "Add Resume"}</Button>
        </div>
      </form>
    </Form>
  );
}

export default function Resumes() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editResume, setEditResume] = useState<Resume | null>(null);
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: resumes, isLoading } = useListResumes();
  const deleteResume = useDeleteResume();

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Resumes</h1>
          <p className="text-muted-foreground text-sm">{resumes?.length ?? 0} versions tracked</p>
        </div>
        <Button onClick={() => { setEditResume(null); setDialogOpen(true); }}>
          <Plus className="w-4 h-4 mr-1" /> Add Version
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
      ) : !resumes?.length ? (
        <div className="py-16 flex flex-col items-center text-muted-foreground gap-3">
          <FileText className="w-10 h-10 opacity-20" />
          <p className="font-medium">No resume versions yet</p>
          <Button onClick={() => setDialogOpen(true)}><Plus className="w-4 h-4 mr-1" /> Add Resume</Button>
        </div>
      ) : (
        <div className="space-y-3">
          {resumes.map((resume) => (
            <Card key={resume.id} data-testid={`card-resume-${resume.id}`} className="group hover:shadow-sm transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    {resume.status === "Active" ? <Star className="w-5 h-5 text-primary fill-primary" /> : <FileText className="w-5 h-5 text-primary" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-sm">{resume.versionName}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[resume.status] ?? ""}`}>{resume.status}</span>
                      {resume.targetRole && <span className="text-xs text-muted-foreground">{resume.targetRole}</span>}
                    </div>
                    {resume.description && <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{resume.description}</p>}
                    <p className="text-xs text-muted-foreground mt-0.5">Added {format(parseISO(resume.createdAt as string), "MMM d, yyyy")}</p>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    {resume.fileUrl && (
                      <a href={resume.fileUrl} target="_blank" rel="noopener noreferrer">
                        <Button variant="ghost" size="icon" className="h-8 w-8"><ExternalLink className="w-3.5 h-3.5" /></Button>
                      </a>
                    )}
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditResume(resume); setDialogOpen(true); }}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => { deleteResume.mutate({ id: resume.id }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListResumesQueryKey() }); toast({ title: "Resume deleted" }); } }); }}><Trash2 className="w-3.5 h-3.5" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editResume ? "Edit Resume" : "Add Resume Version"}</DialogTitle></DialogHeader>
          <ResumeFormContent resume={editResume} onClose={() => setDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
