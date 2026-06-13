import { useState } from "react";
import { useListApplications, useCreateApplication, useUpdateApplication, useDeleteApplication, getListApplicationsQueryKey } from "@workspace/api-client-react";
import type { Application, ApplicationInput } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search, Briefcase, ExternalLink, Trash2, Pencil, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { format, parseISO } from "date-fns";

const STATUSES = ["Applied", "Screening", "Interview", "Offer", "Rejected", "Withdrawn"];
const STATUS_COLORS: Record<string, string> = {
  Applied: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  Screening: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  Interview: "bg-violet-500/10 text-violet-600 border-violet-500/20",
  Offer: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  Rejected: "bg-red-500/10 text-red-600 border-red-500/20",
  Withdrawn: "bg-gray-500/10 text-gray-600 border-gray-500/20",
};

const schema = z.object({
  company: z.string().min(1, "Company is required"),
  role: z.string().min(1, "Role is required"),
  status: z.string().min(1),
  salary: z.string().optional(),
  applicationDate: z.string().min(1, "Date is required"),
  referralStatus: z.string().optional(),
  jobUrl: z.string().optional(),
  location: z.string().optional(),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

function AppForm({ app, onClose }: { app?: Application | null; onClose: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const create = useCreateApplication();
  const update = useUpdateApplication();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      company: app?.company ?? "",
      role: app?.role ?? "",
      status: app?.status ?? "Applied",
      salary: app?.salary ?? "",
      applicationDate: app?.applicationDate ?? new Date().toISOString().split("T")[0],
      referralStatus: app?.referralStatus ?? "",
      jobUrl: app?.jobUrl ?? "",
      location: app?.location ?? "",
      notes: app?.notes ?? "",
    },
  });

  const onSubmit = (data: FormData) => {
    const payload: ApplicationInput = {
      company: data.company,
      role: data.role,
      status: data.status,
      applicationDate: data.applicationDate,
      salary: data.salary || undefined,
      referralStatus: data.referralStatus || undefined,
      jobUrl: data.jobUrl || undefined,
      location: data.location || undefined,
      notes: data.notes || undefined,
    };
    if (app) {
      update.mutate({ id: app.id, data: payload }, {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListApplicationsQueryKey() });
          toast({ title: "Application updated" });
          onClose();
        },
      });
    } else {
      create.mutate({ data: payload }, {
        onSuccess: () => {
          qc.invalidateQueries({ queryKey: getListApplicationsQueryKey() });
          toast({ title: "Application added" });
          onClose();
        },
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="company" render={({ field }) => (
            <FormItem><FormLabel>Company</FormLabel><FormControl><Input data-testid="input-company" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="role" render={({ field }) => (
            <FormItem><FormLabel>Role</FormLabel><FormControl><Input data-testid="input-role" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="status" render={({ field }) => (
            <FormItem><FormLabel>Status</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger data-testid="select-status"><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            <FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="applicationDate" render={({ field }) => (
            <FormItem><FormLabel>Application Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl><FormMessage /></FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="salary" render={({ field }) => (
            <FormItem><FormLabel>Salary Range</FormLabel><FormControl><Input placeholder="$120,000 - $150,000" {...field} /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="location" render={({ field }) => (
            <FormItem><FormLabel>Location</FormLabel><FormControl><Input placeholder="Remote" {...field} /></FormControl></FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="referralStatus" render={({ field }) => (
            <FormItem><FormLabel>Referral</FormLabel><FormControl><Input placeholder="None" {...field} /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="jobUrl" render={({ field }) => (
            <FormItem><FormLabel>Job URL</FormLabel><FormControl><Input placeholder="https://..." {...field} /></FormControl></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="notes" render={({ field }) => (
          <FormItem><FormLabel>Notes</FormLabel><FormControl><Textarea rows={2} {...field} /></FormControl></FormItem>
        )} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" data-testid="button-submit" disabled={create.isPending || update.isPending}>
            {app ? "Update" : "Add Application"}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export default function Applications() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editApp, setEditApp] = useState<Application | null>(null);
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: apps, isLoading } = useListApplications();
  const deleteApp = useDeleteApplication();

  const filtered = (apps ?? []).filter((a) => {
    const matchStatus = statusFilter === "all" || a.status === statusFilter;
    const matchSearch = !search || a.company.toLowerCase().includes(search.toLowerCase()) || a.role.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const handleDelete = (id: number) => {
    deleteApp.mutate({ id }, {
      onSuccess: () => {
        qc.invalidateQueries({ queryKey: getListApplicationsQueryKey() });
        toast({ title: "Application deleted" });
      },
    });
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Applications</h1>
          <p className="text-muted-foreground text-sm">{apps?.length ?? 0} total applications</p>
        </div>
        <Button data-testid="button-add-application" onClick={() => { setEditApp(null); setDialogOpen(true); }}>
          <Plus className="w-4 h-4 mr-1" /> Add Application
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input data-testid="input-search" placeholder="Search company or role..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {["all", ...STATUSES].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${statusFilter === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}
            >
              {s === "all" ? "All" : s}
            </button>
          ))}
        </div>
      </div>

      {/* Applications list */}
      {isLoading ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="py-20 flex flex-col items-center text-muted-foreground gap-3">
          <Briefcase className="w-12 h-12 opacity-20" />
          <p className="font-medium">No applications found</p>
          <p className="text-sm">Start tracking your job search by adding an application</p>
          <Button onClick={() => { setEditApp(null); setDialogOpen(true); }}><Plus className="w-4 h-4 mr-1" /> Add Application</Button>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((app) => (
            <Card key={app.id} data-testid={`card-application-${app.id}`} className="hover:shadow-sm transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Briefcase className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-sm">{app.company}</p>
                      <span className="text-muted-foreground text-xs">•</span>
                      <p className="text-sm text-muted-foreground">{app.role}</p>
                    </div>
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${STATUS_COLORS[app.status] ?? ""}`}>{app.status}</span>
                      {app.salary && <span className="text-xs text-muted-foreground">{app.salary}</span>}
                      {app.location && <span className="text-xs text-muted-foreground">{app.location}</span>}
                      <span className="text-xs text-muted-foreground">{format(parseISO(app.applicationDate), "MMM d, yyyy")}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {app.jobUrl && (
                      <a href={app.jobUrl} target="_blank" rel="noopener noreferrer">
                        <Button variant="ghost" size="icon" className="h-8 w-8"><ExternalLink className="w-3.5 h-3.5" /></Button>
                      </a>
                    )}
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditApp(app); setDialogOpen(true); }}><Pencil className="w-3.5 h-3.5" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive" onClick={() => handleDelete(app.id)}><Trash2 className="w-3.5 h-3.5" /></Button>
                    <Link href={`/applications/${app.id}`}>
                      <Button variant="ghost" size="icon" className="h-8 w-8"><ChevronRight className="w-3.5 h-3.5" /></Button>
                    </Link>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editApp ? "Edit Application" : "Add Application"}</DialogTitle></DialogHeader>
          <AppForm app={editApp} onClose={() => setDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
