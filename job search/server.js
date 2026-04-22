const express = require("express");
const axios = require("axios");
const cors = require("cors");
const path = require("path");
const dotenv = require("dotenv");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

function cleanRole(role) {
  return (role || "").trim().replace(/\s+/g, " ");
}

function buildRapidApiHeaders(host) {
  return {
    "x-rapidapi-key": process.env.RAPIDAPI_KEY,
    "x-rapidapi-host": host,
    "Content-Type": "application/json"
  };
}

// ── Fallback: Generate role-based job board links ──────────────────────────
function generateFallbackJobs(role) {
  const encoded = encodeURIComponent(role);
  const slug = role.toLowerCase().replace(/\s+/g, "-");
  return [
    {
      title: `${role} – Search on LinkedIn`,
      company: "LinkedIn Jobs",
      location: "India (Remote / Onsite)",
      applyLink: `https://www.linkedin.com/jobs/search/?keywords=${encoded}&location=India`,
      posted: "Live Listings"
    },
    {
      title: `${role} – Search on Naukri`,
      company: "Naukri.com",
      location: "India",
      applyLink: `https://www.naukri.com/${slug}-jobs`,
      posted: "Live Listings"
    },
    {
      title: `${role} – Search on Indeed`,
      company: "Indeed India",
      location: "India",
      applyLink: `https://in.indeed.com/jobs?q=${encoded}&l=India`,
      posted: "Live Listings"
    },
    {
      title: `${role} – Search on Internshala`,
      company: "Internshala",
      location: "India",
      applyLink: `https://internshala.com/jobs/keyword/${encoded}`,
      posted: "Live Listings"
    },
    {
      title: `${role} – Search on Foundit`,
      company: "Foundit (Monster India)",
      location: "India",
      applyLink: `https://www.foundit.in/search-jobs?query=${encoded}`,
      posted: "Live Listings"
    },
    {
      title: `${role} – Search on Unstop`,
      company: "Unstop (D2C)",
      location: "India",
      applyLink: `https://unstop.com/jobs?search=${encoded}`,
      posted: "Live Listings"
    },
    {
      title: `${role} – Search on Shine`,
      company: "Shine.com",
      location: "India",
      applyLink: `https://www.shine.com/job-search/${slug}-jobs`,
      posted: "Live Listings"
    },
    {
      title: `${role} – Search on Glassdoor`,
      company: "Glassdoor India",
      location: "India",
      applyLink: `https://www.glassdoor.co.in/Job/${slug}-jobs-SRCH_KO0,${slug.length}.htm`,
      posted: "Live Listings"
    }
  ];
}

// ── Fallback: Generate role suggestions without any API ────────────────────
function generateFallbackRoles(q) {
  const suffixes = [
    "developer", "engineer", "architect", "lead", "specialist",
    "analyst", "consultant", "intern", "manager", "associate"
  ];
  return suffixes.map((s) => `${q} ${s}`);
}

// ── API: Naukri role discovery (fails silently) ────────────────────────────
async function fetchNaukriRoles(queryText) {
  const baseUrl = process.env.NAUKRI_BASE_URL;
  const host = process.env.NAUKRI_HOST;
  const apiPath = process.env.NAUKRI_DISCOVERY_PATH || "/naukri/discovery/roles";

  if (!baseUrl || !host || !process.env.RAPIDAPI_KEY) return [];

  try {
    const response = await axios.get(`${baseUrl}${apiPath}`, {
      headers: buildRapidApiHeaders(host),
      timeout: 10000
    });

    const raw = response?.data;
    const candidates = Array.isArray(raw)
      ? raw
      : Array.isArray(raw?.data)
      ? raw.data
      : Array.isArray(raw?.roles)
      ? raw.roles
      : [];

    const normalized = candidates
      .map((item) => (typeof item === "string" ? item : item?.role || item?.title || item?.name || ""))
      .filter(Boolean);

    const q = queryText.toLowerCase();
    const filtered = normalized.filter((r) => r.toLowerCase().includes(q));
    return Array.from(new Set(filtered.length ? filtered : normalized)).slice(0, 20);
  } catch {
    return [];
  }
}

// ── API: JSearch (primary jobs provider) ──────────────────────────────────
async function fetchJSearchJobs(role) {
  const baseUrl = process.env.JSEARCH_BASE_URL || "https://jsearch.p.rapidapi.com";
  const host = process.env.JSEARCH_HOST || "jsearch.p.rapidapi.com";
  const searchPath = process.env.JSEARCH_SEARCH_PATH || "/search";
  const pages = Number(process.env.JSEARCH_PAGES || 1);

  const response = await axios.get(`${baseUrl}${searchPath}`, {
    params: {
      query: `${role} jobs in india`,
      page: 1,
      num_pages: pages,
      country: "in",
      date_posted: "all"
    },
    headers: buildRapidApiHeaders(host),
    timeout: 15000
  });

  const list = Array.isArray(response?.data?.data) ? response.data.data : [];
  return list.slice(0, 10).map((job) => ({
    title: job.job_title || "N/A",
    company: job.employer_name || "N/A",
    location: job.job_location || job.job_city || job.job_state || job.job_country || "N/A",
    applyLink: job.job_apply_link || job.job_google_link || "",
    posted: job.job_posted_at_datetime_utc || job.job_posted_human_readable || ""
  }));
}

// ── Routes ─────────────────────────────────────────────────────────────────

// GET /api/roles — role suggestions with full fallback chain
app.get("/api/roles", async (req, res) => {
  const q = cleanRole(req.query.q || "");
  if (!q) return res.status(400).json({ error: "Query q is required" });

  // Try Naukri API first (fails silently inside fetchNaukriRoles)
  const naukriRoles = await fetchNaukriRoles(q);

  // Always merge with generated roles so we always have results
  const generated = generateFallbackRoles(q);
  const roles = Array.from(new Set([...naukriRoles, ...generated])).slice(0, 20);

  return res.json({ query: q, roles });
});

// GET /api/jobs — live jobs with fallback to job board links
app.get("/api/jobs", async (req, res) => {
  const role = cleanRole(req.query.role || process.env.JSEARCH_QUERY_DEFAULT || "full stack developer");
  if (!role) return res.status(400).json({ error: "role is required" });

  // Primary: JSearch via RapidAPI
  if (process.env.RAPIDAPI_KEY) {
    try {
      const jobs = await fetchJSearchJobs(role);
      if (jobs.length > 0) {
        return res.json({ role, count: jobs.length, jobs, source: "rapidapi" });
      }
      // API returned 0 results — fall through to fallback
    } catch {
      // API call failed — fall through to fallback silently
    }
  }

  // Fallback: job board links (always works, no API key needed)
  const jobs = generateFallbackJobs(role);
  return res.json({ role, count: jobs.length, jobs, source: "jobboards" });
});

// Health check
app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "job-search-module" });
});

app.listen(PORT, () => {
  console.log(`Server running: http://localhost:${PORT}`);
});
