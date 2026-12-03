import { useEffect, useState } from 'react';
import { supabase } from './supabase';

/**
 * Exige una sesión de organizador. Una sesión anónima (quien abrió un link) no cuenta:
 * no puede crear grupos (R1). Sin sesión válida, lleva a /entrar.
 */
export function useOrganizer(): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session && !data.session.user.is_anonymous) setReady(true);
      else window.location.replace('/entrar');
    });
    return () => {
      active = false;
    };
  }, []);

  return ready;
}
