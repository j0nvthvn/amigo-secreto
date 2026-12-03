import { createGroup } from '@amigo/shared/api';
import { toIsoDate } from '@amigo/shared/format';
import { groupNameSchema, memberNameSchema } from '@amigo/shared/schemas';
import { strings } from '@amigo/shared/strings';
import { useState, type FormEvent } from 'react';
import { Card, ErrorBox, Layout } from '../components/Layout';
import { GroupFields, parseBudget, type GroupFieldValues } from '../components/GroupFields';
import { messageOf } from '../lib/errors';
import { useOrganizer } from '../lib/organizer';
import { supabase } from '../lib/supabase';

export function NewGroupPage() {
  const ready = useOrganizer();
  const [values, setValues] = useState<GroupFieldValues>({ name: '', eventDate: '', place: '', budget: '' });
  const [participates, setParticipates] = useState(true);
  const [myName, setMyName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const valid =
    groupNameSchema.safeParse(values.name).success &&
    values.eventDate !== '' &&
    (!participates || memberNameSchema.safeParse(myName).success);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!valid) return;
    setBusy(true);
    setError(null);
    try {
      const id = await createGroup(supabase, {
        name: values.name.trim(),
        eventDate: values.eventDate,
        place: values.place.trim() || undefined,
        budgetAmount: parseBudget(values.budget),
        ownerParticipates: participates,
        ownerDisplayName: participates ? myName.trim() : undefined,
      });
      window.location.replace(`/grupos/${id}/administrar`);
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  };

  if (!ready) return <Layout>{null}</Layout>;

  return (
    <Layout>
      <Card>
        <h1>{strings.newGroup.title}</h1>
        <form className="form" onSubmit={submit}>
          <GroupFields values={values} onChange={setValues} minDate={toIsoDate(new Date())} />
          <label className="check">
            <input type="checkbox" checked={participates} onChange={(e) => setParticipates(e.target.checked)} />
            {strings.newGroup.participate}
          </label>
          {participates ? (
            <label>
              {strings.newGroup.myName}
              <input value={myName} onChange={(e) => setMyName(e.target.value)} maxLength={40} />
            </label>
          ) : null}
          <ErrorBox message={error} />
          <button type="submit" className="button" disabled={!valid || busy}>
            {strings.newGroup.create}
          </button>
        </form>
      </Card>
    </Layout>
  );
}
