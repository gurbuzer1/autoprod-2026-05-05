"use client";

import { use } from "react";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import { useRepoId } from "@/lib/useRepoId";
import { fetcher } from "@/lib/fetcher";
import { GenerateTestsPanel } from "@/components/GenerateTestsPanel";
import { AlertCircle, FileCode } from "lucide-react";

interface FileDetail {
  path: string;
  coveragePct: number;
  linesCovered: number;
  linesTotal: number;
  uncoveredLines: number[];
}

interface PageProps {
  params: Promise<{ owner: string; repo: string; path: string[] }>;
}

export default function FileDetailPage({ params }: PageProps) {
  const { owner, repo, path: pathSegments } = use(params);
  const filePath = pathSegments.join("/");
  const { data: session } = useSession();
  const { repoId, isLoading: repoLoading } = useRepoId(owner, repo);

  const encodedPath = encodeURIComponent(filePath);
  const { data: fileDetail, isLoading, error } = useSWR<FileDetail>(
    repoId && session?.accessToken
      ? `/api/repos/${repoId}/files/${encodedPath}`
      : null,
    fetcher(session?.accessToken)
  );

  const loading = repoLoading || isLoading;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <FileCode className="h-6 w-6 text-violet-400" />
        <div>
          <h1 className="text-xl font-bold font-mono break-all">{filePath}</h1>
          <p className="text-sm text-gray-400">
            {owner}/{repo}
          </p>
        </div>
      </div>

      {loading && (
        <div className="space-y-3 animate-pulse">
          <div className="h-6 bg-gray-800 rounded w-1/4" />
          <div className="h-32 bg-gray-800 rounded-lg" />
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 text-red-400 bg-red-950 border border-red-800 rounded-lg p-4">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>Failed to load file details.</span>
        </div>
      )}

      {fileDetail && (
        <>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
            <Stat label="Coverage" value={`${fileDetail.coveragePct.toFixed(1)}%`} />
            <Stat label="Lines Covered" value={String(fileDetail.linesCovered)} />
            <Stat label="Total Lines" value={String(fileDetail.linesTotal)} />
            <Stat
              label="Uncovered Lines"
              value={fileDetail.uncoveredLines.length > 0
                ? fileDetail.uncoveredLines.slice(0, 6).join(", ") + (fileDetail.uncoveredLines.length > 6 ? "…" : "")
                : "None"}
            />
          </div>
          <GenerateTestsPanel
            repoId={repoId!}
            filePath={filePath}
            accessToken={session?.accessToken}
          />
        </>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-500 uppercase tracking-wider">{label}</p>
      <p className="font-mono font-semibold mt-1 truncate" title={value}>{value}</p>
    </div>
  );
}
