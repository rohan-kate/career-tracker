import { useState } from "react";
import { useListSkills, useCreateSkill, useUpdateSkill, useDeleteSkill, getListSkillsQueryKey } from "@workspace/api-client-react";
import type { Skill, SkillInput } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Zap, Trash2, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";

const CATEGORIES = ["Technical", "Cloud", "DevOps", "Design", "Soft Skills", "Management", "Data", "Other"];
const PROFICIENCIES = ["Beginner", "Intermediate", "Advanced", "Expert"];
const PROF_COLORS: Record<string, string> = {
  Beginner: "bg-gray-500/10 text-gray-600",
  Intermediate: "bg-blue-500/10 text-blue-600",
  Advanced: "bg-violet-500/10 text-violet-600",
  Expert: "bg-emerald-500/10 text-emerald-600",
};
const PROF_WIDTH: Record<string, string> = {
  Beginner: "w-1/4",
  Intermediate: "w-2/4",
  Advanced: "w-3/4",
  Expert: "w-full",
};

const schema = z.object({
  name: z.string().min(1, "Name is required"),
  category: z.string().min(1),
  proficiency: z.string().min(1),
  yearsOfExp: z.coerce.number().min(0).optional(),
});
type FormData = z.infer<typeof schema>;

function SkillForm({ skill, onClose }: { skill?: Skill | null; onClose: () => void }) {
  const qc = useQueryClient();
  const { toast } = useToast();
  const create = useCreateSkill();
  const update = useUpdateSkill();

  const form = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: skill?.name ?? "",
      category: skill?.category ?? "Technical",
      proficiency: skill?.proficiency ?? "Intermediate",
      yearsOfExp: skill?.yearsOfExp ?? undefined,
    },
  });

  const onSubmit = (data: FormData) => {
    const payload: SkillInput = { name: data.name, category: data.category, proficiency: data.proficiency, yearsOfExp: data.yearsOfExp };
    if (skill) {
      update.mutate({ id: skill.id, data: payload }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListSkillsQueryKey() }); toast({ title: "Skill updated" }); onClose(); },
      });
    } else {
      create.mutate({ data: payload }, {
        onSuccess: () => { qc.invalidateQueries({ queryKey: getListSkillsQueryKey() }); toast({ title: "Skill added" }); onClose(); },
      });
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem><FormLabel>Skill Name</FormLabel><FormControl><Input placeholder="TypeScript" {...field} /></FormControl><FormMessage /></FormItem>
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
          <FormField control={form.control} name="proficiency" render={({ field }) => (
            <FormItem><FormLabel>Proficiency</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                <SelectContent>{PROFICIENCIES.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
              </Select>
            <FormMessage /></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="yearsOfExp" render={({ field }) => (
          <FormItem><FormLabel>Years of Experience</FormLabel><FormControl><Input type="number" min={0} {...field} /></FormControl></FormItem>
        )} />
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={create.isPending || update.isPending}>{skill ? "Update" : "Add Skill"}</Button>
        </div>
      </form>
    </Form>
  );
}

export default function Skills() {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editSkill, setEditSkill] = useState<Skill | null>(null);
  const [catFilter, setCatFilter] = useState("all");
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: skills, isLoading } = useListSkills();
  const deleteSkill = useDeleteSkill();

  const cats = ["all", ...new Set((skills ?? []).map((s) => s.category))];
  const filtered = catFilter === "all" ? (skills ?? []) : (skills ?? []).filter((s) => s.category === catFilter);

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Skills</h1>
          <p className="text-muted-foreground text-sm">{skills?.length ?? 0} skills tracked</p>
        </div>
        <Button onClick={() => { setEditSkill(null); setDialogOpen(true); }}>
          <Plus className="w-4 h-4 mr-1" /> Add Skill
        </Button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {cats.map((c) => (
          <button key={c} onClick={() => setCatFilter(c)} className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${catFilter === c ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}>
            {c === "all" ? "All" : c}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="py-16 flex flex-col items-center text-muted-foreground gap-3">
          <Zap className="w-10 h-10 opacity-20" />
          <p className="font-medium">No skills added yet</p>
          <Button onClick={() => setDialogOpen(true)}><Plus className="w-4 h-4 mr-1" /> Add Skill</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((skill) => (
            <Card key={skill.id} data-testid={`card-skill-${skill.id}`} className="group hover:shadow-sm transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-semibold text-sm">{skill.name}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{skill.category}{skill.yearsOfExp ? ` · ${skill.yearsOfExp}y exp` : ""}</p>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditSkill(skill); setDialogOpen(true); }}><Pencil className="w-3 h-3" /></Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => { deleteSkill.mutate({ id: skill.id }, { onSuccess: () => { qc.invalidateQueries({ queryKey: getListSkillsQueryKey() }); toast({ title: "Skill removed" }); } }); }}><Trash2 className="w-3 h-3" /></Button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${PROF_COLORS[skill.proficiency] ?? ""}`}>{skill.proficiency}</span>
                  </div>
                  <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                    <div className={`h-full bg-primary rounded-full transition-all ${PROF_WIDTH[skill.proficiency] ?? "w-1/2"}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editSkill ? "Edit Skill" : "Add Skill"}</DialogTitle></DialogHeader>
          <SkillForm skill={editSkill} onClose={() => setDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
