"use client";

import { cn } from "@/lib/cn";

interface FileHeatCellProps {
  path: string;
  coveragePct: number;
  onClick?: () => void;
}

function heatClass(pct: number): string {
  if (pct < 40) return "bg-red-600 text-white";
  if (pct < 60) return "bg-orange-500 text-white";
  if (pct < 80) return "bg-yellow-400 text-gray-900";
  if (pct < 90) return "bg-green-400 text-gray-900";
  return "bg-emerald-500 text-gray-900";
}

export function FileHeatCell({ path, coveragePct, onClick }: FileHeatCellProps) {
  const filename = path.split("/").pop() ?? path;

  return (
    <button
      onClick={onClick}
      title={`${path}\n${coveragePct.toFixed(1)}% covered`}
      className={cn(
        "flex flex-col items-start justify-between p-2.5 rounded-lg h-16 w-full text-left transition-opacity hover:opacity-80 focus:outline-none focus:ring-2 focus:ring-violet-500",
        heatClass(coveragePct)
      )}
    >
      <span className="text-xs font-mono font-medium truncate w-full leading-tight">
        {filename}
      </span>
      <span className="text-xs font-bold tabular-nums">
        {coveragePct.toFixed(0)}%
      </span>
    </button>
  );
}
