import { useTheme } from "@/components/theme-provider";
import { Moon, Sun, Monitor, Palette } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Settings() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="p-6 space-y-6 max-w-2xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Customize your CareerTrack experience</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base"><Palette className="w-4 h-4" /> Appearance</CardTitle>
          <CardDescription>Choose how CareerTrack looks for you</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-3 gap-3">
          {[
            { value: "light" as const, label: "Light", icon: Sun },
            { value: "dark" as const, label: "Dark", icon: Moon },
          ].map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              data-testid={`theme-${value}`}
              onClick={() => setTheme(value)}
              className={cn(
                "flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all",
                theme === value
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:border-primary/40"
              )}
            >
              <div className={cn(
                "w-10 h-10 rounded-lg flex items-center justify-center",
                value === "light" ? "bg-white border border-gray-200 shadow-sm" : "bg-gray-900 border border-gray-700"
              )}>
                <Icon className={cn("w-5 h-5", value === "light" ? "text-amber-500" : "text-blue-400")} />
              </div>
              <span className="text-sm font-medium">{label}</span>
              {theme === value && <span className="text-xs text-primary font-medium">Active</span>}
            </button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">About CareerTrack</CardTitle>
          <CardDescription>Application version and info</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex justify-between py-2 border-b border-border">
            <span className="text-muted-foreground">Version</span>
            <span className="font-medium font-mono">1.0.0</span>
          </div>
          <div className="flex justify-between py-2 border-b border-border">
            <span className="text-muted-foreground">Database</span>
            <span className="font-medium">PostgreSQL</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-muted-foreground">Stack</span>
            <span className="font-medium">React + Express</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
