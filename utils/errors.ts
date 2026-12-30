import { isAxiosError } from 'axios';

import i18n from '@/services/i18n';

/** Show the server's message when there is one, otherwise a generic one. */
export function getErrorMessage(error: unknown, fallback = i18n.t('common.somethingWrong')): string {
  if (isAxiosError<{ message?: string }>(error)) {
    if (!error.response) return i18n.t('errors.network');
    return error.response.data?.message ?? fallback;
  }
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function getErrorStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined;
}
