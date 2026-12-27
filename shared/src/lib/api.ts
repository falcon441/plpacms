import { useCallback, useEffect, useState } from "react";
import { sampleApi, SampleError } from "@shared/sample";

export class ApiError extends Error {
  constructor(message: string, public status: number, public field?: string) {
    super(message);
  }
}

const API_URL: string = import.meta.env.VITE_API_URL ?? "";

/**
 * Every question the screens ask goes through here.
 * No VITE_API_URL: sample data in the browser. With it: the real backend, using HttpOnly cookie sessions.
 */
export async function api<T = unknown>(path: string, body?: unknown, method = body === undefined ? "GET" : "POST"): Promise<T> {
  if (!API_URL) {
    try {
      return (await sampleApi(path, method, (body ?? {}) as Record<string, unknown>)) as T;
    } catch (e) {
      throw e instanceof SampleError ? new ApiError(e.message, e.status, e.field) : e;
    }
  }
  let res: Response;
  try {
    res = await fetch(API_URL + path, {
      method,
      credentials: "include",
      headers: body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError("We could not reach the server. Check your connection and try again.", 0);
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(data?.message ?? "Something went wrong. Try again.", res.status, data?.field);
  return data as T;
}

export function useQuery<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<ApiError | null>(null);

  const reload = useCallback(async () => {
    if (!path) return;
    try {
      setData(await api<T>(path));
      setError(null);
    } catch (e) {
      setError(e as ApiError);
    }
  }, [path]);

  useEffect(() => {
    setData(null);
    setError(null);
    void reload();
  }, [reload]);

  return { data, error, reload, setData };
}

/** Runs one action at a time and keeps its error message. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  /** Resolves to true when `fn` finished without an error. */
  const run = async (fn: () => Promise<void>) => {
    if (busy) return false;
    setBusy(true);
    setError(null);
    try {
      await fn();
      return true;
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError("Something went wrong. Try again.", 0));
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, error, run, setError };
}
