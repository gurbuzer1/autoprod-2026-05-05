"use client";

import { useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { apiFetch } from "@/lib/fetcher";
import { CopyButton } from "./CopyButton";
import { Zap, AlertCircle } from "lucide-react";

interface GenerateTestsPanelProps {
  repoId: string;
  filePath: string;
  accessToken?: string;
}

interface GenerateResponse {
  testCode: string;
  language?: string;
}

export function GenerateTestsPanel({
  repoId,
  filePath,
  accessToken,
}: GenerateTestsPanelProps) {
  const [testCode, setTestCode] = useState<string | null>(null);
  const [language, setLanguage] = useState("typescript");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleGenerate() {
    if (!accessToken) return;
    setLoading(true);
    setError(null);
    try {
      const result = await apiFetch<GenerateResponse>(
        `/api/repos/${repoId}/generate-tests`,
        {
          method: "POST",
          body: JSON.stringify({ filePath }),
        },
        accessToken
      );
      setTestCode(result.testCode);
      if (result.language) setLanguage(result.language);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to generate tests");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
        <h2 className="text-sm font-semibold text-gray-300">Test Generator</h2>
        <button
          onClick={handleGenerate}
          disabled={loading || !accessToken}
          className="inline-flex items-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-sm font-medium px-4 py-1.5 rounded-lg transition-colors"
        >
          <Zap className="h-4 w-4" />
          {loading ? "Generating…" : "Generate Tests"}
        </button>
      </div>

      {loading && (
        <div className="p-5 space-y-2 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-4 bg-gray-800 rounded"
              style={{ width: `${60 + i * 8}%` }}
            />
          ))}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 text-red-400 bg-red-950 border-t border-red-800 p-4 text-sm">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {testCode && !loading && (
        <div className="relative">
          <div className="absolute top-3 right-3 z-10">
            <CopyButton text={testCode} />
          </div>
          <SyntaxHighlighter
            language={language}
            style={vscDarkPlus}
            customStyle={{
              margin: 0,
              borderRadius: 0,
              background: "#0d1117",
              fontSize: "0.8rem",
              maxHeight: "480px",
              overflowY: "auto",
            }}
            showLineNumbers
          >
            {testCode}
          </SyntaxHighlighter>
        </div>
      )}

      {!testCode && !loading && !error && (
        <p className="text-gray-500 text-sm text-center py-10">
          Click &ldquo;Generate Tests&rdquo; to create test stubs for this file.
        </p>
      )}
    </div>
  );
}
