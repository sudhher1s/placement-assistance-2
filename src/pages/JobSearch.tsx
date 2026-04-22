import { useEffect, useMemo, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

type JobItem = {
  title: string;
  company: string;
  location: string;
  applyLink: string;
  posted?: string;
};

const JOB_API_BASE = (import.meta.env.VITE_JOB_SEARCH_API_BASE as string | undefined)?.trim() || "http://localhost:5001";

export default function JobSearch() {
  const [role, setRole] = useState("");
  const [roles, setRoles] = useState<string[]>([]);
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [loadingRoles, setLoadingRoles] = useState(false);
  const [loadingJobs, setLoadingJobs] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [serviceOk, setServiceOk] = useState<boolean | null>(null);

  const busy = loadingRoles || loadingJobs;

  const trimmedRole = useMemo(() => role.trim(), [role]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch(`${JOB_API_BASE}/health`);
        if (!mounted) return;
        setServiceOk(res.ok);
      } catch {
        if (!mounted) return;
        setServiceOk(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  async function fetchRoles() {
    if (!trimmedRole) {
      setError("Enter a role first.");
      return;
    }

    setError(null);
    setLoadingRoles(true);
    try {
      const res = await fetch(`${JOB_API_BASE}/api/roles?q=${encodeURIComponent(trimmedRole)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || data?.details || "Failed to fetch role suggestions");
      setRoles(Array.isArray(data?.roles) ? data.roles : []);
    } catch (e: any) {
      setError(e?.message || "Failed to fetch role suggestions. Ensure Job Search module backend is running on port 5001.");
    } finally {
      setLoadingRoles(false);
    }
  }

  async function fetchJobs() {
    if (!trimmedRole) {
      setError("Enter a role first.");
      return;
    }

    setError(null);
    setLoadingJobs(true);
    try {
      const res = await fetch(`${JOB_API_BASE}/api/jobs?role=${encodeURIComponent(trimmedRole)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || data?.details || "Failed to fetch jobs");
      setJobs(Array.isArray(data?.jobs) ? data.jobs : []);
    } catch (e: any) {
      setError(e?.message || "Failed to fetch jobs. Ensure Job Search module backend is running on port 5001.");
    } finally {
      setLoadingJobs(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 space-y-6">
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle>Job Search Module</CardTitle>
            <CardDescription>
              Search by role, get suggestions, and fetch live jobs from the integrated module.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {serviceOk === false ? (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                Job Search service is offline. Start it with: npm --prefix "job search" run dev
              </div>
            ) : null}

            <div className="flex flex-col gap-3 md:flex-row">
              <Input
                placeholder="Example: full stack developer"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") fetchJobs();
                }}
              />
              <div className="flex gap-2">
                <Button type="button" variant="secondary" onClick={fetchRoles} disabled={busy}>
                  {loadingRoles ? "Loading..." : "Get Related Roles"}
                </Button>
                <Button type="button" onClick={fetchJobs} disabled={busy}>
                  {loadingJobs ? "Loading..." : "Fetch Jobs"}
                </Button>
              </div>
            </div>

            {!!error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="text-lg">Role Suggestions</CardTitle>
            </CardHeader>
            <CardContent>
              {roles.length ? (
                <div className="flex flex-wrap gap-2">
                  {roles.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setRole(item)}
                      className="rounded-full border border-border px-3 py-1 text-sm transition-colors hover:bg-muted"
                    >
                      {item}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No suggestions yet.</p>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/60">
            <CardHeader>
              <CardTitle className="text-lg">Jobs</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {jobs.length ? (
                jobs.map((job, index) => (
                  <div key={`${job.title}-${job.company}-${index}`} className="rounded-lg border border-border p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{job.title}</h3>
                      <Badge variant="secondary">{job.company}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">{job.location || "N/A"}</p>
                    {job.posted ? <p className="text-xs text-muted-foreground mt-1">Posted: {job.posted}</p> : null}
                    {job.applyLink ? (
                      <a
                        href={job.applyLink}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2 inline-block text-sm text-primary hover:underline"
                      >
                        Apply Link
                      </a>
                    ) : null}
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No jobs yet.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
