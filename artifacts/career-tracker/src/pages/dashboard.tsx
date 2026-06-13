import { useGetDashboardStats, useGetApplicationPipeline, useGetRecentActivity, useGetUpcomingInterviews } from "@workspace/api-client-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";
import { Briefcase, Calendar, Award, Target, CheckSquare, TrendingUp, Clock, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { format, parseISO } from "date-fns";

const STATUS_COLORS: Record<string, string> = {
  Applied: "#6366f1",
  Screening: "#f59e0b",
  Interview: "#3b82f6",
  Offer: "#10b981",
  Rejected: "#ef4444",
  Withdrawn: "#6b7280",
};

const ACTIVITY_ICONS: Record<string, React.ReactNode> = {
  application: <Briefcase className="w-3.5 h-3.5" />,
  interview: <Calendar className="w-3.5 h-3.5" />,
  note: <Activity className="w-3.5 h-3.5" />,
};

function StatCard({ icon, label, value, sub, color }: { icon: React.ReactNode; label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <Card>
      <CardContent className="pt-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{label}</p>
            <p className="text-2xl font-bold mt-1 font-mono" style={color ? { color } : {}}>{value}</p>
            {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
          </div>
          <div className="p-2 rounded-lg bg-primary/10 text-primary">{icon}</div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetDashboardStats();
  const { data: pipeline, isLoading: pipelineLoading } = useGetApplicationPipeline();
  const { data: activity, isLoading: activityLoading } = useGetRecentActivity();
  const { data: upcoming, isLoading: upcomingLoading } = useGetUpcomingInterviews();

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Your career search at a glance</p>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {statsLoading ? (
          Array.from({ length: 5 }).map((_, i) => <Card key={i}><CardContent className="pt-5"><Skeleton className="h-16 w-full" /></CardContent></Card>)
        ) : stats ? (
          <>
            <StatCard icon={<Briefcase className="w-4 h-4" />} label="Total Apps" value={stats.totalApplications} sub={`${stats.activeApplications} active`} />
            <StatCard icon={<Calendar className="w-4 h-4" />} label="Interviews" value={stats.interviewsScheduled} sub="scheduled" color="#6366f1" />
            <StatCard icon={<TrendingUp className="w-4 h-4" />} label="Offers" value={stats.offersReceived} sub="received" color="#10b981" />
            <StatCard icon={<Target className="w-4 h-4" />} label="Response Rate" value={`${stats.responseRate}%`} sub={`${stats.goalsCompleted}/${stats.totalGoals} goals`} />
            <StatCard icon={<CheckSquare className="w-4 h-4" />} label="Today Tasks" value={`${stats.tasksCompletedToday}/${stats.tasksToday}`} sub="completed" />
          </>
        ) : null}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pipeline chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Application Pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            {pipelineLoading ? (
              <Skeleton className="h-48 w-full" />
            ) : pipeline && pipeline.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={pipeline} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis dataKey="status" tick={{ fontSize: 11 }} className="fill-muted-foreground" />
                  <YAxis tick={{ fontSize: 11 }} className="fill-muted-foreground" allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ fontSize: 12, borderRadius: 8 }}
                    formatter={(v) => [v, "Applications"]}
                  />
                  <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                    {pipeline.map((entry) => (
                      <Cell key={entry.status} fill={STATUS_COLORS[entry.status] ?? "#6366f1"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-48 flex flex-col items-center justify-center text-muted-foreground gap-2">
                <Briefcase className="w-8 h-8 opacity-30" />
                <p className="text-sm">No applications yet</p>
                <Link href="/applications"><span className="text-xs text-primary cursor-pointer hover:underline">Add your first application</span></Link>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming interviews */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Clock className="w-4 h-4" /> Upcoming Interviews
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingLoading ? (
              Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)
            ) : upcoming && upcoming.length > 0 ? (
              upcoming.map((interview) => (
                <div key={interview.id} className="p-3 rounded-lg bg-muted/50 border border-border">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{interview.company ?? "Company"}</p>
                      <p className="text-xs text-muted-foreground truncate">{interview.role ?? interview.type}</p>
                    </div>
                    <Badge variant="outline" className="text-xs flex-shrink-0">{interview.type}</Badge>
                  </div>
                  <p className="text-xs text-primary mt-1.5 font-medium">
                    {format(parseISO(interview.scheduledAt as string), "MMM d, h:mm a")}
                  </p>
                </div>
              ))
            ) : (
              <div className="py-8 flex flex-col items-center text-muted-foreground gap-2">
                <Calendar className="w-7 h-7 opacity-30" />
                <p className="text-xs">No upcoming interviews</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent activity */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Activity className="w-4 h-4" /> Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent>
          {activityLoading ? (
            Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10 w-full mb-2" />)
          ) : activity && activity.length > 0 ? (
            <div className="space-y-2">
              {activity.map((item) => (
                <div key={item.id} className="flex items-start gap-3 py-2 border-b border-border last:border-0">
                  <div className="p-1.5 rounded-md bg-primary/10 text-primary mt-0.5 flex-shrink-0">
                    {ACTIVITY_ICONS[item.type] ?? <Activity className="w-3.5 h-3.5" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{item.title}</p>
                    <p className="text-xs text-muted-foreground truncate">{item.description}</p>
                  </div>
                  <p className="text-xs text-muted-foreground flex-shrink-0">
                    {format(parseISO(item.timestamp), "MMM d")}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-8 flex flex-col items-center text-muted-foreground gap-2">
              <Activity className="w-7 h-7 opacity-30" />
              <p className="text-sm">No recent activity</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
