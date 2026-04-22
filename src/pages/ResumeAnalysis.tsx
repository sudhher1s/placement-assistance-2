import { useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

type AnalyzeResult = {
  atsScore?: number;
  semanticSimilarity?: number;
  matchedSkills?: string[];
  missingSkills?: string[];
  extraSkills?: string[];
  modelRecommendations?: string[];
  geminiRecommendations?: string[];
  recommendationSource?: string;
  geminiStatus?: string;
  sectionScores?: {
    projects?: number;
    internship?: number;
    achievements?: number;
    quantifiedImpact?: number;
  };
  modelInfo?: {
    vocabularySize?: number;
    resumeCount?: number;
    jdCount?: number;
    trainedAt?: string;
  };
};

const ATS_API_BASE = (import.meta.env.VITE_RESUME_ANALYZER_API_BASE as string | undefined)?.trim() || "http://localhost:5000";

function SkillGroup({ title, items, tone }: { title: string; items?: string[]; tone: "ok" | "warn" | "info" }) {
  const toneClass = tone === "ok" ? "bg-success/15 text-success" : tone === "warn" ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary";
  return (
    <Card className="border-border/60">
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {items?.length ? (
          <div className="flex flex-wrap gap-2">
            {items.map((item) => (
              <span key={item} className={`rounded-full px-3 py-1 text-xs font-medium ${toneClass}`}>
                {item}
              </span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No items.</p>
        )}
      </CardContent>
    </Card>
  );
}

export default function ResumeAnalysis() {
  const [resumePdf, setResumePdf] = useState<File | null>(null);
  const [jobDescriptionPdf, setJobDescriptionPdf] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [serviceOk, setServiceOk] = useState<boolean | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch(`${ATS_API_BASE}/api/health`);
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

  async function analyze() {
    if (!resumePdf) {
      setError("Resume PDF is required.");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const payload = new FormData();
      payload.append("resumePdf", resumePdf);
      if (jobDescriptionPdf) payload.append("jobDescriptionPdf", jobDescriptionPdf);

      const res = await fetch(`${ATS_API_BASE}/api/analyze`, {
        method: "POST",
        body: payload,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Failed to analyze resume");
      setResult(data as AnalyzeResult);
    } catch (e: any) {
      setError(e?.message || "Failed to analyze resume. Ensure Resume Analyzer backend is running on port 5000.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 space-y-6">
        <Card className="border-border/60">
          <CardHeader>
            <CardTitle>Resume ATS Analyzer Module</CardTitle>
            <CardDescription>
              Upload your resume PDF and optional job description PDF to evaluate ATS readiness.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {serviceOk === false ? (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                Resume Analyzer service is offline. Start it with: npm --prefix "resume anylsis/backend" run dev
              </div>
            ) : null}

            <div className="grid gap-3 md:grid-cols-2">
              <label className="rounded-lg border border-border p-3 text-sm">
                <div className="font-medium mb-2">Resume PDF (required)</div>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setResumePdf(e.target.files?.[0] || null)}
                  className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-primary-foreground"
                />
              </label>

              <label className="rounded-lg border border-border p-3 text-sm">
                <div className="font-medium mb-2">Job Description PDF (optional)</div>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={(e) => setJobDescriptionPdf(e.target.files?.[0] || null)}
                  className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-accent-foreground"
                />
              </label>
            </div>

            <div className="flex items-center gap-3">
              <Button type="button" onClick={analyze} disabled={loading}>
                {loading ? "Analyzing..." : "Analyze Resume"}
              </Button>
              {resumePdf ? <Badge variant="secondary">{resumePdf.name}</Badge> : null}
            </div>

            {!!error && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </div>
            )}
          </CardContent>
        </Card>

        {result ? (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card className="border-border/60">
                <CardHeader>
                  <CardTitle className="text-sm text-muted-foreground">ATS Score</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{Math.round(Number(result.atsScore || 0))}%</p>
                </CardContent>
              </Card>

              <Card className="border-border/60">
                <CardHeader>
                  <CardTitle className="text-sm text-muted-foreground">Semantic Similarity</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{Math.round(Number(result.semanticSimilarity || 0))}%</p>
                </CardContent>
              </Card>

              <Card className="border-border/60">
                <CardHeader>
                  <CardTitle className="text-sm text-muted-foreground">Model Vocabulary</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{Number(result.modelInfo?.vocabularySize || 0)}</p>
                </CardContent>
              </Card>

              <Card className="border-border/60">
                <CardHeader>
                  <CardTitle className="text-sm text-muted-foreground">Recommendation Source</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-lg font-semibold capitalize">{result.recommendationSource || "rule-based"}</p>
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
              <SkillGroup title="Matched Skills" items={result.matchedSkills} tone="ok" />
              <SkillGroup title="Missing Skills" items={result.missingSkills} tone="warn" />
              <SkillGroup title="Extra Skills" items={result.extraSkills} tone="info" />
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="border-border/60">
                <CardHeader>
                  <CardTitle className="text-lg">Model Recommendations</CardTitle>
                </CardHeader>
                <CardContent>
                  {result.modelRecommendations?.length ? (
                    <ul className="space-y-2 text-sm">
                      {result.modelRecommendations.map((item) => (
                        <li key={item} className="rounded-md bg-muted px-3 py-2">{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No model recommendations.</p>
                  )}
                </CardContent>
              </Card>

              <Card className="border-border/60">
                <CardHeader>
                  <CardTitle className="text-lg">Gemini Recommendations</CardTitle>
                  <CardDescription>{result.geminiStatus || "No Gemini status returned."}</CardDescription>
                </CardHeader>
                <CardContent>
                  {result.geminiRecommendations?.length ? (
                    <ul className="space-y-2 text-sm">
                      {result.geminiRecommendations.map((item) => (
                        <li key={item} className="rounded-md bg-muted px-3 py-2">{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-muted-foreground">No Gemini recommendations.</p>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card className="border-border/60">
              <CardHeader>
                <CardTitle className="text-lg">Section Scores</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-md border border-border p-3 text-sm">Projects: {Math.round(Number(result.sectionScores?.projects || 0))}%</div>
                <div className="rounded-md border border-border p-3 text-sm">Internship: {Math.round(Number(result.sectionScores?.internship || 0))}%</div>
                <div className="rounded-md border border-border p-3 text-sm">Achievements: {Math.round(Number(result.sectionScores?.achievements || 0))}%</div>
                <div className="rounded-md border border-border p-3 text-sm">Impact: {Math.round(Number(result.sectionScores?.quantifiedImpact || 0))}%</div>
              </CardContent>
            </Card>
          </>
        ) : null}
      </main>
    </div>
  );
}
