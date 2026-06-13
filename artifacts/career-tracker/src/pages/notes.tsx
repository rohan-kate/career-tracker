import { useState } from "react";
import { useListNotes, useCreateNote, useUpdateNote, useDeleteNote, useListApplications, getListNotesQueryKey } from "@workspace/api-client-react";
import type { Note, NoteInput } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, StickyNote, Trash2, Pencil, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { format, parseISO } from "date-fns";

const schema = z.object({
  title: z.string().min(1, "Title is required"),
  content: z.string(),
  applicationId: z.coerce.number().optional(),
  tags: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

function NoteForm({ note, onClose }: { note?: Note | null; onClose: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const create = useCreateNote();
  const update = useUpdateNote();
  const { data: apps } = useListApplications();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: note?.title ?? "",
      content: note?.content ?? "",
      applicationId: note?.applicationId ?? undefined,
      tags: note?.tags ?? "",
    },
  });

  const onSubmit = (data: FormData) => {
    const payload: NoteInput = {
      title: data.title, content: data.content,
      applicationId: data.applicationId || undefined,
      tags: data.tags || undefined,
    };
    if (note) {
      update.mutate({ id: note.id, data: payload }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListNotesQueryKey() }); toast({ title: "Note updated" }); onClose(); },
      });
    } else {
      create.mutate({ data: payload }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListNotesQueryKey() }); toast({ title: "Note saved" }); onClose(); },
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="title" render={({ field }) => (
          <FormItem><FormLabel>Title</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="content" render={({ field }) => (
          <FormItem><FormLabel>Content</FormLabel><FormControl><Textarea rows={5} {...field} /></FormControl></FormItem>
        )} />
        <div className="grid grid-cols-2 gap-4">
          <FormField control={form.control} name="applicationId" render={({ field }) => (
            <FormItem><FormLabel>Link to Application</FormLabel>
              <Select onValueChange={(v) => field.onChange(v === "none" ? undefined : parseInt(v))} defaultValue={field.value ? String(field.value) : "none"}>
                <FormControl><SelectTrigger><SelectValue placeholder="None" /></SelectTrigger></FormControl>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {(apps ?? []).map((a) => <SelectItem key={a.id} value={String(a.id)}>{a.company} — {a.role}</SelectItem>)}
                </SelectContent>
              </Select>
            </FormItem>
          )} />
          <FormField control={form.control} name="tags" render={({ field }) => (
            <FormItem><FormLabel>Tags (comma-separated)</FormLabel><FormControl><Input placeholder="prep,google,interview" {...field} /></FormControl></FormItem>
          )} />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={create.isPending || update.isPending}>{note ? "Update" : "Save Note"}</Button>
        </div>
      </form>
    </Form>
  );
}

export default function Notes() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editNote, setEditNote] = useState<Note | null>(null);
  const [viewNote, setViewNote] = useState<Note | null>(null);
  const [search, setSearch] = useState("");
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: notes, isLoading } = useListNotes();
  const deleteNote = useDeleteNote();

  const filtered = (notes ?? []).filter((n) =>
    !search || n.title.toLowerCase().includes(search.toLowerCase()) || n.content.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notes</h1>
          <p className="text-muted-foreground text-sm">{notes?.length ?? 0} notes</p>
        </div>
        <Button onClick={() => { setEditNote(null); setDialogOpen(true); }}>
          <Plus className="w-4 h-4 mr-1" /> Add Note
        </Button>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Search notes..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="py-16 flex flex-col items-center text-muted-foreground gap-3">
          <StickyNote className="w-10 h-10 opacity-20" />
          <p className="font-medium">No notes yet</p>
          <Button onClick={() => setDialogOpen(true)}><Plus className="w-4 h-4 mr-1" /> Add Note</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((note) => (
            <Card key={note.id} data-testid={`card-note-${note.id}`} className="group cursor-pointer hover:shadow-sm transition-shadow" onClick={() => setViewNote(note)}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-sm line-clamp-1">{note.title}</CardTitle>
                  <div className="flex gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" onClick={(e) => e.stopPropagation()}>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => { setEditNote(note); setDialogOpen(true); }}><Pencil className="w-3 h-3" /></Button>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive hover:text-destructive" onClick={() => { deleteNote.mutate({ id: note.id }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListNotesQueryKey() }); toast({ title: "Note deleted" }); } }); }}><Trash2 className="w-3 h-3" /></Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground line-clamp-3 whitespace-pre-wrap">{note.content}</p>
                <div className="flex items-center justify-between mt-3">
                  <div className="flex flex-wrap gap-1">
                    {note.tags?.split(",").filter(Boolean).map((t) => (
                      <span key={t} className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">{t.trim()}</span>
                    ))}
                  </div>
                  <span className="text-xs text-muted-foreground">{format(parseISO(note.createdAt as string), "MMM d")}</span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* View note */}
      <Dialog open={!!viewNote} onOpenChange={() => setViewNote(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{viewNote?.title}</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">{viewNote?.content}</p>
        </DialogContent>
      </Dialog>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editNote ? "Edit Note" : "Add Note"}</DialogTitle></DialogHeader>
          <NoteForm note={editNote} onClose={() => setDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
