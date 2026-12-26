/* Calls the journal API and turns every failure into a sentence worth showing. */
export async function api<T>(path: string, method: "GET" | "POST" | "DELETE", body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api/journal/${path}`, {
      method,
      ...(body !== undefined && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }),
    })
  } catch {
    throw new Error("No connection. Your words are still saved on this device.")
  }
  const data = await response.json().catch(() => null)
  if (!response.ok) throw new Error(data?.error ?? "Something went wrong. Try again.")
  return data as T
}

export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong. Try again."

export const SOLID =
  "flex min-h-12 cursor-pointer items-center justify-center rounded-[2px] bg-primary px-6 text-[16px] font-medium text-primary-foreground transition-opacity disabled:cursor-default disabled:opacity-35"

export const QUIET =
  "min-h-12 cursor-pointer px-4 text-[16px] text-soft transition-colors hover:text-foreground disabled:cursor-default disabled:opacity-35"

export const FIELD =
  "w-full rounded-[2px] border border-input bg-card px-4 py-3 text-[16px] leading-[1.6] transition-colors placeholder:text-muted-foreground focus:border-primary focus:outline-none"
