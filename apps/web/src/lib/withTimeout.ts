// Rejects if a request takes too long, so buttons never stay stuck on "busy".
export function withTimeout<T>(promise: Promise<T>, ms = 20000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error("This is taking too long. Check your connection and try again.")), ms),
    ),
  ]);
}

export function errorMessage(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}
