export function apiErrorMessage(error: unknown, fallback: string): string {
  if (error && typeof error === 'object' && 'data' in error) {
    const message = (error as { data?: { error?: { message?: string } } }).data?.error?.message;
    if (message) {
      return message;
    }
  }
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  if (error && typeof error === 'object' && 'error' in error) {
    const nested = (error as { error?: unknown }).error;
    if (typeof nested === 'string' && nested.trim()) return nested;
    if (nested instanceof Error && nested.message.trim()) return nested.message;
  }
  return fallback;
}
