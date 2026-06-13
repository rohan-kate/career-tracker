import { useState } from "react";
import { useListCertifications, useCreateCertification, useUpdateCertification, useDeleteCertification, getListCertificationsQueryKey } from "@workspace/api-client-react";
import type { Certification, CertificationInput } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Award, Trash2, Pencil, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO } from "date-fns";

const STATUSES = ["Earned", "In Progress", "Planned", "Expired"];
const STATUS_COLORS: Record<string, string> = {
  Earned: "bg-emerald-500/10 text-emerald-600",
  "In Progress": "bg-blue-500/10 text-blue-600",
  Planned: "bg-amber-500/10 text-amber-600",
  Expired: "bg-red-500/10 text-red-600",
};

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  issuer: z.string().min(1, "Issuer is required"),
  status: z.string().min(1),
  issuedDate: z.string().optional(),
  expiryDate: z.string().optional(),
  credentialUrl: z.string().optional(),
  credentialId: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

function CertForm({ cert, onClose }: { cert?: Certification | null; onClose: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const create = useCreateCertification();
  const update = useUpdateCertification();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: cert?.name ?? "",
      issuer: cert?.issuer ?? "",
      status: cert?.status ?? "Earned",
      issuedDate: cert?.issuedDate ?? "",
      expiryDate: cert?.expiryDate ?? "",
      credentialUrl: cert?.credentialUrl ?? "",
      credentialId: cert?.credentialId ?? "",
    },
  });

  const onSubmit = (data: FormData) => {
    const payload: CertificationInput = {
      name: data.name, issuer: data.issuer, status: data.status,
      issuedDate: data.issuedDate || undefined, expiryDate: data.expiryDate || undefined,
      credentialUrl: data.credentialUrl || undefined, credentialId: data.credentialId || undefined,
    };
    if (cert) {
      update.mutate({ id: cert.id, data: payload }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListCertificationsQueryKey() }); toast({ title: "Certification updated" }); onClose(); },
      });
    } else {
      create.mutate({ data: payload }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListCertificationsQueryKey() }); toast({ title: "Certification added" }); onClose(); },
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem><FormLabel>Certification Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="issuer" render={({ field }) => (
            <FormItem><FormLabel>Issuer</FormLabel><FormControl><Input placeholder="AWS, Google..." {...field} /></FormControl><FormMessage /></FormItem>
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
          <FormField control={form.control} name="issuedDate" render={({ field }) => (
            <FormItem><FormLabel>Issued Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="expiryDate" render={({ field }) => (
            <FormItem><FormLabel>Expiry Date</FormLabel><FormControl><Input type="date" {...field} /></FormControl></FormItem>
          )} />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="credentialId" render={({ field }) => (
            <FormItem><FormLabel>Credential ID</FormLabel><FormControl><Input {...field} /></FormControl></FormItem>
          )} />
          <FormField control={form.control} name="credentialUrl" render={({ field }) => (
            <FormItem><FormLabel>Credential URL</FormLabel><FormControl><Input placeholder="https://..." {...field} /></FormControl></FormItem>
          )} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={create.isPending || update.isPending}>{cert ? "Update" : "Add"}</Button>
        </div>
      </form>
    </Form>
  );
}

export default function Certifications() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editCert, setEditCert] = useState<Certification | null>(null);
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: certs, isLoading } = useListCertifications();
  const deleteCert = useDeleteCertification();

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Certifications</h1>
          <p className="text-muted-foreground text-sm">{certs?.length ?? 0} certifications</p>
        </div>
        <Button onClick={() => { setEditCert(null); setDialogOpen(true); }}>
          <Plus className="w-4 h-4 mr-1" /> Add Certification
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}</div>
      ) : !certs?.length ? (
        <div className="py-16 flex flex-col items-center text-muted-foreground gap-3">
          <Award className="w-10 h-10 opacity-20" />
          <p className="font-medium">No certifications yet</p>
          <Button onClick={() => setDialogOpen(true)}><Plus className="w-4 h-4 mr-1" /> Add Certification</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {certs.map((cert) => (
            <Card key={cert.id} data-testid={`card-cert-${cert.id}`} className="group hover:shadow-sm transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-sm">{cert.name}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLORS[cert.status] ?? ""}`}>{cert.status}</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{cert.issuer}</p>
                    <div className="flex flex-wrap gap-3 mt-2 text-xs text-muted-foreground">
                      {cert.issuedDate && <span>Issued: {format(parseISO(cert.issuedDate), "MMM yyyy")}</span>}
                      {cert.expiryDate && <span>Expires: {format(parseISO(cert.expiryDate), "MMM yyyy")}</span>}
                      {cert.credentialId && <span>ID: {cert.credentialId}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                    {cert.credentialUrl && (
                      <a href={cert.credentialUrl} target="_blank" rel="noopener noreferrer">
                        <Button variant="ghost" size="icon" className="h-7 w-7"><ExternalLink className="w-3 h-3" /></Button>
                      </a>
                    )}
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditCert(cert); setDialogOpen(true); }}><Pencil className="w-3 h-3" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => { deleteCert.mutate({ id: cert.id }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListCertificationsQueryKey() }); toast({ title: "Certification removed" }); } }); }}><Trash2 className="w-3 h-3" /></Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editCert ? "Edit Certification" : "Add Certification"}</DialogTitle></DialogHeader>
          <CertForm cert={editCert} onClose={() => setDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
