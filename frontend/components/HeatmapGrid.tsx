"use client";

import { useRouter } from "next/navigation";
import { FileHeatCell } from "./FileHeatCell";

interface FileEntry {
  path: string;
  coveragePct: number;
  linesCovered: number;
  linesTotal: number;
}

interface HeatmapGridProps {
  files: FileEntry[];
  owner: string;
  repo: string;
}

export function HeatmapGrid({ files, owner, repo }: HeatmapGridProps) {
  const router = useRouter();

  if (files.length === 0) {
    return (
      <p className="text-gray-500 text-center py-12">
        No file coverage data available.
      </p>
    );
  }

  // Sort by coverage ascending so worst files appear first
  const sorted = [...files].sort((a, b) => a.coveragePct - b.coveragePct);

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-gray-400">{files.length} files</p>
        <Legend />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2">
        {sorted.map((file) => (
          <FileHeatCell
            key={file.path}
            path={file.path}
            coveragePct={file.coveragePct}
            onClick={() =>
              router.push(`/repo/${owner}/${repo}/file/${file.path}`)
            }
          />
        ))}
      </div>
    </div>
  );
}

function Legend() {
  const items = [
    { label: "0-39%", className: "bg-red-600" },
    { label: "40-59%", className: "bg-orange-500" },
    { label: "60-79%", className: "bg-yellow-400" },
    { label: "80-89%", className: "bg-green-400" },
    { label: "90%+", className: "bg-emerald-500" },
  ];

  return (
    <div className="flex items-center gap-2 flex-wrap justify-end">
      {items.map(({ label, className }) => (
        <span key={label} className="flex items-center gap-1 text-xs text-gray-400">
          <span className={`inline-block w-3 h-3 rounded-sm ${className}`} />
          {label}
        </span>
      ))}
    </div>
  );
}
