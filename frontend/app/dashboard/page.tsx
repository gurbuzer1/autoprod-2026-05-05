"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import useSWR, { mutate } from "swr";
import Link from "next/link";
import { fetcher, apiFetch } from "@/lib/fetcher";
import { GitBranch, Plus, RefreshCw, AlertCircle } from "lucide-react";

interface Repo {
  id: string;
  fullName: string;
  owner: string;
  name: string;
  lastAnalyzedAt?: string;
  coveragePct?: number;
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const { data: repos, isLoading, error } = useSWR<Repo[]>(
    session?.accessToken ? "/api/repos" : null,
    fetcher(session?.accessToken)
  );

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Repositories</h1>
      </div>

      <AddRepoForm accessToken={session?.accessToken} />

      {isLoading && <ReposSkeleton />}
      {error && (
        <div className="flex items-center gap-2 text-red-400 bg-red-950 border border-red-800 rounded-lg p-4">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>Failed to load repositories. Check your connection.</span>
        </div>
      )}
      {repos && repos.length === 0 && (
        <p className="text-gray-500 text-center py-12">
          No repositories connected yet. Add one above.
        </p>
      )}
      {repos && repos.length > 0 && (
        <div className="grid gap-4">
          {repos.map((repo) => (
            <RepoCard
              key={repo.id}
              repo={repo}
              accessToken={session?.accessToken}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function AddRepoForm({ accessToken }: { accessToken?: string }) {
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    const [owner, name] = value.trim().split("/");
    if (!owner || !name) {
      setErr('Use "owner/repo" format');
      return;
    }
    setLoading(true);
    try {
      await apiFetch("/api/repos", { method: "POST", body: JSON.stringify({ owner, name }) }, accessToken);
      setValue("");
      mutate("/api/repos");
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Failed to add repo");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
      <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">
        Connect New Repository
      </h2>
      <div className="flex gap-3">
        <input
          type="text"
          placeholder="owner/repo"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-100 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500"
        />
        <button
          type="submit"
          disabled={loading || !value}
          className="inline-flex items-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
        >
          <Plus className="h-4 w-4" />
          {loading ? "Adding…" : "Add"}
        </button>
      </div>
      {err && <p className="text-red-400 text-sm mt-2">{err}</p>}
    </form>
  );
}

function RepoCard({ repo, accessToken }: { repo: Repo; accessToken?: string }) {
  const [scanning, setScanning] = useState(false);

  async function triggerScan() {
    setScanning(true);
    try {
      await apiFetch(`/api/repos/${repo.id}/scan`, { method: "POST" }, accessToken);
      mutate("/api/repos");
    } catch {
      // silently ignore — UI will show stale data
    } finally {
      setScanning(false);
    }
  }

  const coverage = repo.coveragePct;

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <GitBranch className="h-5 w-5 text-violet-400 shrink-0" />
        <div className="min-w-0">
          <Link
            href={`/repo/${repo.owner}/${repo.name}`}
            className="font-medium hover:text-violet-400 transition-colors truncate block"
          >
            {repo.fullName}
          </Link>
          {repo.lastAnalyzedAt && (
            <p className="text-xs text-gray-500">
              Last scan: {new Date(repo.lastAnalyzedAt).toLocaleString()}
            </p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-4 shrink-0">
        {coverage != null && (
          <span className={`text-sm font-bold px-2 py-1 rounded ${coverageBadgeClass(coverage)}`}>
            {coverage.toFixed(1)}%
          </span>
        )}
        <button
          onClick={triggerScan}
          disabled={scanning}
          className="inline-flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 disabled:opacity-50 text-sm px-3 py-1.5 rounded-lg transition-colors"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${scanning ? "animate-spin" : ""}`} />
          {scanning ? "Scanning…" : "Scan"}
        </button>
      </div>
    </div>
  );
}

function coverageBadgeClass(pct: number): string {
  if (pct < 40) return "bg-red-600 text-white";
  if (pct < 60) return "bg-orange-500 text-white";
  if (pct < 80) return "bg-yellow-400 text-gray-900";
  if (pct < 90) return "bg-green-400 text-gray-900";
  return "bg-emerald-500 text-gray-900";
}

function ReposSkeleton() {
  return (
    <div className="grid gap-4">
      {[1, 2, 3].map((i) => (
        <div key={i} className="bg-gray-900 border border-gray-800 rounded-xl p-5 animate-pulse">
          <div className="h-5 bg-gray-800 rounded w-1/3" />
          <div className="h-3 bg-gray-800 rounded w-1/5 mt-2" />
        </div>
      ))}
    </div>
  );
}
