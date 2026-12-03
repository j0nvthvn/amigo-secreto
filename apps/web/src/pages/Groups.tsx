import { getMyGroups, type MyGroup } from '@amigo/shared/api';
import { formatEventDate } from '@amigo/shared/format';
import { strings } from '@amigo/shared/strings';
import { useEffect, useState } from 'react';
import { Card, ErrorBox, Layout } from '../components/Layout';
import { messageOf } from '../lib/errors';
import { useOrganizer } from '../lib/organizer';
import { supabase } from '../lib/supabase';

export function GroupsPage() {
  const ready = useOrganizer();
  const [groups, setGroups] = useState<MyGroup[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    getMyGroups(supabase).then(setGroups, (e: unknown) => setError(messageOf(e)));
  }, [ready]);

  const signOut = async () => {
    await supabase.auth.signOut({ scope: 'local' });
    window.location.replace('/');
  };

  return (
    <Layout>
      <h1>{strings.web.myGroups}</h1>
      <ErrorBox message={error} />
      {!groups && !error ? <p className="muted">{strings.common.loading}</p> : null}
      {groups?.length === 0 ? <p className="muted">{strings.home.empty}</p> : null}
      {groups?.map((g) => (
        <Card key={g.group_id}>
          <h2>
            <a href={`/grupos/${g.group_id}`}>{g.name}</a>
          </h2>
          <p>{formatEventDate(g.event_date)}</p>
          <span className="badge">{g.archived ? strings.status.archived : strings.status[g.status]}</span>
        </Card>
      ))}
      <div className="actions">
        <a className="button" href="/grupos/nuevo">
          {strings.home.createGroup}
        </a>
        <button type="button" className="button secondary" onClick={() => void signOut()}>
          {strings.web.signOut}
        </button>
      </div>
    </Layout>
  );
}
