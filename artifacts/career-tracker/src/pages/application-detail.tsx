import { useParams } from "wouter";
import { useGetApplication, useListInterviews, useListNotes, getListInterviewsQueryKey, getListNotesQueryKey } from "@workspace/api-client-react";
import { ArrowLeft, Calendar, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { format, parseISO } from "date-fns";

const STATUS_COLORS: Record<string, string> = {
  Applied: "bg-blue-500/10 text-blue-600",
  Screening: "bg-amber-500/10 text-amber-600",
  Interview: "bg-violet-500/10 text-violet-600",
  Offer: "bg-emerald-500/10 text-emerald-600",
  Rejected: "bg-red-500/10 text-red-600",
  Withdrawn: "bg-gray-500/10 text-gray-600",
};

export default function ApplicationDetail() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id ?? "0", 10);
  const { data: app, isLoading } = useGetApplication(id, { query: { enabled: !!id } });
  const { data: allInterviews } = useListInterviews();
  const { data: allNotes } = useListNotes();

  const interviews = (allInterviews ?? []).filter((i) => i.applicationId === id);
  const notes = (allNotes ?? []).filter((n) => n.applicationId === id);

  if (isLoading) {
    return (
      <div className="p-6 space-y-4 max-w-4xl mx-auto">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (!app) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Application not found</p>
        <Link href="/applications"><Button variant="link" className="mt-2">Back to Applications</Button></Link>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <Link href="/applications"><Button variant="ghost" size="icon"><ArrowLeft className="w-4 h-4" /></Button></Link>
        <div>
          <h1 className="text-xl font-bold">{app.company}</h1>
          <p className="text-muted-foreground text-sm">{app.role}</p>
        </div>
        <span className={`ml-auto px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[app.status] ?? ""}`}>{app.status}</span>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
        {[
          { label: "Applied", value: format(parseISO(app.applicationDate), "MMM d, yyyy") },
          { label: "Salary", value: app.salary ?? "—" },
          { label: "Location", value: app.location ?? "—" },
          { label: "Referral", value: app.referralStatus ?? "None" },
        ].map(({ label, value }) => (
          <div key={label} className="bg-muted/40 rounded-lg p-3">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="font-medium mt-0.5">{value}</p>
          </div>
        ))}
      </div>

      {app.notes && (
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Notes</CardTitle></CardHeader>
          <CardContent><p className="text-sm text-muted-foreground whitespace-pre-wrap">{app.notes}</p></CardContent>
        </Card>
      )}

      {/* Interviews */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2"><Calendar className="w-4 h-4" /> Interviews ({interviews.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {interviews.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">No interviews yet</p>
          ) : interviews.map((interview) => (
            <div key={interview.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/40">
              <div>
                <p className="text-sm font-medium">{interview.type} Interview</p>
                <p className="text-xs text-muted-foreground">{format(parseISO(interview.scheduledAt as string), "MMM d, yyyy h:mm a")}</p>
                {interview.interviewerName && <p className="text-xs text-muted-foreground">with {interview.interviewerName}</p>}
              </div>
              <Badge variant="outline">{interview.status}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Notes */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2"><StickyNote className="w-4 h-4" /> Notes ({notes.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {notes.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">No notes yet</p>
          ) : notes.map((note) => (
            <div key={note.id} className="p-3 rounded-lg bg-muted/40">
              <p className="text-sm font-medium">{note.title}</p>
              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{note.content}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
