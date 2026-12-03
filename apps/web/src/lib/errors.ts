import { ApiError } from '@amigo/shared/api';
import { errorText } from '@amigo/shared/errors';

export function messageOf(e: unknown): string {
  return e instanceof ApiError ? e.message : errorText(e);
}
