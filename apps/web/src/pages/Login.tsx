import { strings } from '@amigo/shared/strings';
import { useState, type FormEvent } from 'react';
import { Card, ErrorBox, Layout } from '../components/Layout';
import { supabase } from '../lib/supabase';

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const { error: failed } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (failed) {
      setError(failed.code === 'invalid_credentials' ? strings.web.loginFailed : strings.web.loginError);
      setBusy(false);
      return;
    }
    window.location.replace('/grupos');
  };

  return (
    <Layout>
      <Card>
        <h1>{strings.web.organize}</h1>
        <p className="muted">{strings.web.loginExplain}</p>
        <form className="form" onSubmit={submit}>
          <label>
            {strings.login.email}
            <input type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            {strings.login.password}
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <ErrorBox message={error} />
          <button type="submit" className="button" disabled={busy}>
            {strings.login.signIn}
          </button>
        </form>
      </Card>
    </Layout>
  );
}
