import { strings } from '@amigo/shared/strings';
import { useEffect, useState } from 'react';
import { GroupView, loadGroup, type GroupData } from '../components/GroupView';
import { ErrorBox, Layout } from '../components/Layout';
import { messageOf } from '../lib/errors';
import { useOrganizer } from '../lib/organizer';

/** El grupo visto por quien organiza: no puede abrir links de su propio grupo (docs/DECISIONS.md, I13). */
export function GroupPage({ groupId }: { groupId: string }) {
  const ready = useOrganizer();
  const [data, setData] = useState<GroupData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    loadGroup(groupId).then(setData, (e: unknown) => setError(messageOf(e)));
  }, [ready, groupId]);

  return (
    <Layout>
      <nav className="actions">
        <a href="/grupos">{strings.web.myGroups}</a>
        {data?.detail.is_owner ? <a href={`/grupos/${groupId}/administrar`}>{strings.group.manage}</a> : null}
      </nav>
      <ErrorBox message={error} />
      {data ? <GroupView groupId={groupId} initial={data} /> : error ? null : <p className="muted">{strings.common.loading}</p>}
    </Layout>
  );
}

