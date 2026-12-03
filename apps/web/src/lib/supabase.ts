import { createSupabaseClient } from '@amigo/shared/supabase';
import { env } from './env';

export const supabase = createSupabaseClient(env.supabaseUrl, env.supabaseAnonKey, {
  auth: { persistSession: true, autoRefreshToken: true, flowType: 'pkce' },
});

async function createSessionIfMissing(): Promise<void> {
  const { data } = await supabase.auth.getSession();
  if (data.session) return;
  const { error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
}

let pending: Promise<void> | null = null;

/**
 * Sesión actual, o una anónima nueva (participantes sin cuenta). Las llamadas simultáneas
 * comparten la misma: con dos sesiones, una reclamaría el link y la otra quedaría fuera.
 */
export function ensureSession(): Promise<void> {
  pending ??= createSessionIfMissing().finally(() => {
    pending = null;
  });
  return pending;
}
