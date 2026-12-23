import { isAxiosError } from 'axios';

/** Show the server's message when there is one, otherwise a generic one. */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (isAxiosError<{ message?: string }>(error)) {
    if (!error.response) return 'No internet connection. Please try again.';
    return error.response.data?.message ?? fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function getErrorStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined;
}
