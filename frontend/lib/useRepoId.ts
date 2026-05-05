"use client";

import useSWR from "swr";
import { useSession } from "next-auth/react";
import { fetcher } from "./fetcher";

interface RepoIdResult {
  id: string;
  owner: string;
  name: string;
  fullName: string;
}

export function useRepoId(owner: string, repo: string) {
  const { data: session } = useSession();
  const { data, error, isLoading } = useSWR<RepoIdResult>(
    session?.accessToken
      ? `/api/repos/by-slug?owner=${encodeURIComponent(owner)}&repo=${encodeURIComponent(repo)}`
      : null,
    fetcher(session?.accessToken)
  );

  return { repoId: data?.id, data, error, isLoading };
}
