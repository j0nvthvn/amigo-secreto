import { ApiError, openInvite } from '@amigo/shared/api';
import { strings } from '@amigo/shared/strings';
import { useEffect, useState } from 'react';
import { GroupView, loadGroup, type GroupData } from '../components/GroupView';
import { Card, Layout } from '../components/Layout';
import { messageOf } from '../lib/errors';
import { ensureSession, supabase } from '../lib/supabase';

type State =
  | { kind: 'loading' }
  | { kind: 'problem'; title: string; help: string }
  | { kind: 'ready'; groupId: string; data: GroupData };

const problems: Partial<Record<string, { title: string; help: string }>> = {
  claimed_by_other: { title: strings.invite.claimedByOtherTitle, help: strings.invite.claimedByOtherHelp },
  already_member: { title: strings.invite.alreadyMemberTitle, help: strings.invite.alreadyMemberHelp },
  invalid_token: { title: strings.invite.invalidTitle, help: strings.invite.invalidHelp },
};

export function InvitePage({ token }: { token: string }) {
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await ensureSession();
        const { group_id } = await openInvite(supabase, token);
        const data = await loadGroup(group_id);
        if (active) setState({ kind: 'ready', groupId: group_id, data });
      } catch (e) {
        if (!active) return;
        const known = e instanceof ApiError && e.code ? problems[e.code] : undefined;
        setState({ kind: 'problem', ...(known ?? { title: strings.invite.failedTitle, help: messageOf(e) }) });
      }
    })();
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <Layout>
      {state.kind === 'loading' ? <p className="muted center">{strings.invite.opening}</p> : null}
      {state.kind === 'problem' ? (
        <Card>
          <h1>{state.title}</h1>
          <p>{state.help}</p>
        </Card>
      ) : null}
      {state.kind === 'ready' ? <GroupView groupId={state.groupId} initial={state.data} /> : null}
    </Layout>
  );
}
