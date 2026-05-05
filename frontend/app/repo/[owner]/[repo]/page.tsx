"use client";

import { use } from "react";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import { useRepoId } from "@/lib/useRepoId";
import { fetcher } from "@/lib/fetcher";
import { HeatmapGrid } from "@/components/HeatmapGrid";
import { AlertCircle } from "lucide-react";

interface FileEntry {
  path: string;
  coveragePct: number;
  linesCovered: number;
  linesTotal: number;
}

interface AnalysisResult {
  id: string;
  createdAt: string;
  overallCoverage: number;
  files: FileEntry[];
}

interface PageProps {
  params: Promise<{ owner: string; repo: string }>;
}

export default function RepoCoveragePage({ params }: PageProps) {
  const { owner, repo } = use(params);
  const { data: session } = useSession();
  const { repoId, isLoading: repoLoading, error: repoError } = useRepoId(owner, repo);

  const { data: analysis, isLoading: analysisLoading, error: analysisError } = useSWR<AnalysisResult>(
    repoId && session?.accessToken ? `/api/repos/${repoId}/analyses/latest` : null,
    fetcher(session?.accessToken)
  );

  const isLoading = repoLoading || analysisLoading;
  const error = repoError || analysisError;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">
          {owner}/{repo}
        </h1>
        {analysis && (
          <p className="text-gray-400 mt-1">
            Overall coverage:{" "}
            <span className="font-semibold text-white">
              {analysis.overallCoverage.toFixed(1)}%
            </span>{" "}
            &mdash; {new Date(analysis.createdAt).toLocaleString()}
          </p>
        )}
      </div>

      {isLoading && <HeatmapSkeleton />}
      {error && (
        <div className="flex items-center gap-2 text-red-400 bg-red-950 border border-red-800 rounded-lg p-4">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>Failed to load coverage data.</span>
        </div>
      )}
      {analysis && (
        <HeatmapGrid
          files={analysis.files}
          owner={owner}
          repo={repo}
        />
      )}
    </div>
  );
}

function HeatmapSkeleton() {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 animate-pulse">
      {Array.from({ length: 20 }).map((_, i) => (
        <div key={i} className="h-16 bg-gray-800 rounded-lg" />
      ))}
    </div>
  );
}
