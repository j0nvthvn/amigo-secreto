import {
  addMember,
  deleteGroup,
  drawGroup,
  getExclusions,
  getGroup,
  getInviteLinks,
  regenerateInvite,
  removeMember,
  renameMember,
  resetDraw,
  setDrawOptions,
  setExclusions,
  updateGroup,
  type ExclusionPair,
  type GroupDetail,
  type GroupInfo,
  type InviteLink,
} from '@amigo/shared/api';
import { inviteUrl } from '@amigo/shared/links';
import { groupNameSchema, memberNameSchema } from '@amigo/shared/schemas';
import { strings } from '@amigo/shared/strings';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ConfirmDialog, type Confirmation } from '../components/ConfirmDialog';
import { GroupFields, parseBudget, type GroupFieldValues } from '../components/GroupFields';
import { Card, ErrorBox, Layout } from '../components/Layout';
import { ShareButtons, whatsappUrl } from '../components/ShareButtons';
import { messageOf } from '../lib/errors';
import { useOrganizer } from '../lib/organizer';
import { supabase } from '../lib/supabase';

const MIN_MEMBERS = 4;
const m = strings.manage;

interface ManageData {
  detail: GroupDetail;
  links: InviteLink[];
  exclusions: ExclusionPair[];
}

async function loadManage(groupId: string): Promise<ManageData> {
  const [detail, links, exclusions] = await Promise.all([
    getGroup(supabase, groupId),
    getInviteLinks(supabase, groupId),
    getExclusions(supabase, groupId),
  ]);
  return { detail, links, exclusions };
}

type Run = (action: () => Promise<unknown>) => Promise<boolean>;

/** Se reinicia con `key` cuando cambian los datos guardados. */
function DetailsCard({ group, busy, run }: { group: GroupInfo; busy: boolean; run: Run }) {
  const [values, setValues] = useState<GroupFieldValues>({
    name: group.name,
    eventDate: group.event_date,
    place: group.place ?? '',
    budget: group.budget_amount === null ? '' : String(group.budget_amount),
  });

  const save = (event: FormEvent) => {
    event.preventDefault();
    void run(() =>
      updateGroup(supabase, group.id, {
        name: values.name.trim(),
        eventDate: values.eventDate,
        place: values.place.trim() || undefined,
        budgetAmount: parseBudget(values.budget),
        currency: group.currency,
      }),
    );
  };

  return (
    <Card>
      <details>
        <summary>{m.details}</summary>
        <form className="form" onSubmit={save}>
          <GroupFields values={values} onChange={setValues} />
          <button
            type="submit"
            className="button secondary"
            disabled={busy || !values.eventDate || !groupNameSchema.safeParse(values.name).success}
          >
            {strings.common.save}
          </button>
        </form>
      </details>
    </Card>
  );
}

function MemberRow({
  link,
  group,
  isOwner,
  busy,
  run,
  ask,
}: {
  link: InviteLink;
  group: GroupInfo;
  isOwner: boolean;
  busy: boolean;
  run: Run;
  ask: (c: Confirmation) => void;
}) {
  const [newName, setNewName] = useState<string | null>(null);
  const url = inviteUrl(window.location.origin, link.token);
  const editable = !group.archived;

  const rename = async (event: FormEvent) => {
    event.preventDefault();
    const name = newName?.trim() ?? '';
    if (await run(() => renameMember(supabase, link.member_id, name))) setNewName(null);
  };

  return (
    <li className="member">
      <div className="member-head">
        <strong>{link.display_name}</strong>
        <span className="badges">
          {isOwner ? (
            <span className="badge">{m.ownerRow}</span>
          ) : (
            <span className={`badge ${link.claimed ? 'ok' : ''}`}>
              {link.claimed ? strings.group.openedLink : strings.group.notOpenedLink}
            </span>
          )}
          {group.status === 'drawn' ? (
            <span className={`badge ${link.result_viewed ? 'ok' : ''}`}>
              {link.result_viewed ? strings.group.viewedResult : strings.group.notViewedResult}
            </span>
          ) : null}
        </span>
      </div>

      {newName !== null ? (
        <form className="actions" onSubmit={rename}>
          <input aria-label={m.rename} value={newName} onChange={(e) => setNewName(e.target.value)} maxLength={40} autoFocus />
          <button type="submit" className="button small" disabled={busy || !memberNameSchema.safeParse(newName).success}>
            {strings.common.save}
          </button>
          <button type="button" className="link-button" onClick={() => setNewName(null)}>
            {strings.common.cancel}
          </button>
        </form>
      ) : (
        <div className="actions">
          {isOwner ? null : (
            <ShareButtons name={link.display_name} link={url} message={m.shareMessage(link.display_name, group.name, url)} />
          )}
          {editable ? (
            <details className="more">
              <summary aria-label={`Más opciones: ${link.display_name}`}>Más</summary>
              <div className="actions">
                <button type="button" className="link-button" onClick={() => setNewName(link.display_name)}>
                  {m.rename}
                </button>
                {/* El lugar de quien organiza está unido a su cuenta: regenerarlo o quitarlo lo dejaría sin resultado */}
                {isOwner ? null : (
                  <button
                    type="button"
                    className="link-button"
                    disabled={busy}
                    onClick={() =>
                      ask({
                        message: m.regenerateConfirm(link.display_name),
                        action: m.regenerate,
                        danger: true,
                        onConfirm: () => void run(() => regenerateInvite(supabase, link.member_id)),
                      })
                    }
                  >
                    {m.regenerate}
                  </button>
                )}
                {group.status === 'open' && !isOwner ? (
                  <button
                    type="button"
                    className="link-button"
                    disabled={busy}
                    onClick={() =>
                      ask({
                        message: m.removeConfirm(link.display_name),
                        action: m.remove,
                        danger: true,
                        onConfirm: () => void run(() => removeMember(supabase, link.member_id)),
                      })
                    }
                  >
                    {m.remove}
                  </button>
                ) : null}
              </div>
            </details>
          ) : null}
        </div>
      )}
    </li>
  );
}

function ExclusionsCard({ data, open, busy, run }: { data: ManageData; open: boolean; busy: boolean; run: Run }) {
  const { links, exclusions, detail } = data;
  const [giver, setGiver] = useState('');
  const [receiver, setReceiver] = useState('');
  const [couple, setCouple] = useState(true);
  const nameOf = (id: string) => links.find((l) => l.member_id === id)?.display_name ?? '?';
  const same = (a: ExclusionPair, b: ExclusionPair) => a.giver === b.giver && a.receiver === b.receiver;

  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (!giver || !receiver || giver === receiver) return;
    const pairs = [{ giver, receiver }, ...(couple ? [{ giver: receiver, receiver: giver }] : [])];
    const next = [...exclusions, ...pairs.filter((p) => !exclusions.some((e) => same(e, p)))];
    if (await run(() => setExclusions(supabase, detail.group.id, next))) {
      setGiver('');
      setReceiver('');
    }
  };

  return (
    <Card>
      <h2>{m.exclusions}</h2>
      <p className="muted">{m.exclusionsHelp}</p>
      {exclusions.length ? (
        <ul className="members">
          {exclusions.map((pair) => (
            <li key={`${pair.giver}-${pair.receiver}`}>
              <span>{m.exclusionRow(nameOf(pair.giver), nameOf(pair.receiver))}</span>
              {open ? (
                <button
                  type="button"
                  className="link-button"
                  disabled={busy}
                  onClick={() =>
                    void run(() => setExclusions(supabase, detail.group.id, exclusions.filter((e) => !same(e, pair))))
                  }
                >
                  {strings.common.delete}
                </button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <p>{m.noExclusions}</p>
      )}
      {open && links.length >= 2 ? (
        <form className="form" onSubmit={add}>
          <label>
            {m.giver}
            <select value={giver} onChange={(e) => setGiver(e.target.value)}>
              <option value="">{m.choose}</option>
              {links.map((l) => (
                <option key={l.member_id} value={l.member_id}>
                  {l.display_name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {m.receiver}
            <select value={receiver} onChange={(e) => setReceiver(e.target.value)}>
              <option value="">{m.choose}</option>
              {links
                .filter((l) => l.member_id !== giver)
                .map((l) => (
                  <option key={l.member_id} value={l.member_id}>
                    {l.display_name}
                  </option>
                ))}
            </select>
          </label>
          <label className="check">
            <input type="checkbox" checked={couple} onChange={(e) => setCouple(e.target.checked)} />
            {m.couple}
          </label>
          <button type="submit" className="button secondary" disabled={busy || !giver || !receiver || giver === receiver}>
            {m.addExclusion}
          </button>
        </form>
      ) : null}
    </Card>
  );
}

export function ManagePage({ groupId }: { groupId: string }) {
  const ready = useOrganizer();
  const [data, setData] = useState<ManageData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [newMember, setNewMember] = useState('');
  const closeDialog = useCallback(() => setConfirmation(null), []);

  useEffect(() => {
    if (!ready) return;
    loadManage(groupId).then(setData, (e: unknown) => setError(messageOf(e)));
  }, [ready, groupId]);

  const run: Run = async (action) => {
    setBusy(true);
    setError(null);
    try {
      await action();
      setData(await loadManage(groupId));
      return true;
    } catch (e) {
      setError(messageOf(e));
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (!data) {
    return (
      <Layout>
        <ErrorBox message={error} />
        {error ? <a href="/grupos">{strings.web.myGroups}</a> : <p className="muted">{strings.common.loading}</p>}
      </Layout>
    );
  }

  const { detail, links } = data;
  const { group } = detail;
  const open = group.status === 'open' && !group.archived;

  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (await run(() => addMember(supabase, groupId, newMember.trim()))) setNewMember('');
  };

  // Valida sin guardar (R18) y recién entonces pregunta
  const draw = async () => {
    if (!(await run(() => drawGroup(supabase, groupId, true)))) return;
    setConfirmation({
      message: m.drawConfirm,
      action: m.draw,
      onConfirm: () => void run(() => drawGroup(supabase, groupId, false)),
    });
  };

  const removeGroup = async () => {
    setBusy(true);
    try {
      await deleteGroup(supabase, groupId);
      window.location.replace('/grupos');
    } catch (e) {
      setError(messageOf(e));
      setBusy(false);
    }
  };

  return (
    <Layout>
      <nav className="actions">
        <a href="/grupos">{strings.web.myGroups}</a>
        <a href={`/grupos/${groupId}`}>{strings.web.backToGroup}</a>
      </nav>
      <h1>{group.name}</h1>

      {group.status === 'drawn' ? (
        <Card className="result">
          <h2>{m.drawDone}</h2>
          <p className="muted">{m.announceHelp}</p>
          <a className="button" href={whatsappUrl(m.announceMessage(group.name))} target="_blank" rel="noopener noreferrer">
            {m.announce}
          </a>
        </Card>
      ) : null}

      <Card>
        <h2>{`${m.participants} (${links.length})`}</h2>
        {group.status === 'drawn' ? <p className="muted">{m.lockedAfterDraw}</p> : null}
        <ul className="members">
          {links.map((link) => (
            <MemberRow
              key={link.member_id}
              link={link}
              group={group}
              isOwner={link.member_id === detail.my_member_id}
              busy={busy}
              run={run}
              ask={setConfirmation}
            />
          ))}
        </ul>
        {open ? (
          <form className="form" onSubmit={add}>
            <label>
              {m.addPlaceholder}
              <input value={newMember} onChange={(e) => setNewMember(e.target.value)} maxLength={40} autoComplete="off" />
            </label>
            <button type="submit" className="button secondary" disabled={busy || !memberNameSchema.safeParse(newMember).success}>
              {m.add}
            </button>
          </form>
        ) : null}
      </Card>

      <ExclusionsCard data={data} open={open} busy={busy} run={run} />

      {open ? (
        <Card>
          <h2>{m.options}</h2>
          <label className="check">
            <input
              type="checkbox"
              checked={group.single_cycle}
              disabled={busy}
              onChange={(e) => void run(() => setDrawOptions(supabase, groupId, group.avoid_mutual, e.target.checked))}
            />
            <span>
              {m.singleCycle}
              <small className="muted">{m.singleCycleHelp}</small>
            </span>
          </label>
          {/* Con una sola cadena, evitar pares mutuos no aplica (R15) */}
          {group.single_cycle ? null : (
            <label className="check">
              <input
                type="checkbox"
                checked={group.avoid_mutual}
                disabled={busy}
                onChange={(e) => void run(() => setDrawOptions(supabase, groupId, e.target.checked, group.single_cycle))}
              />
              <span>
                {m.avoidMutual}
                <small className="muted">{m.avoidMutualHelp}</small>
              </span>
            </label>
          )}
        </Card>
      ) : null}

      <ErrorBox message={error} />

      {open ? (
        <>
          {links.length < MIN_MEMBERS ? <p className="muted">{m.minMembers}</p> : null}
          <button type="button" className="button" disabled={busy || links.length < MIN_MEMBERS} onClick={() => void draw()}>
            {m.draw}
          </button>
        </>
      ) : null}

      {group.archived ? null : (
        <DetailsCard key={`${group.name}|${group.event_date}|${group.place}|${group.budget_amount}`} group={group} busy={busy} run={run} />
      )}

      <div className="actions">
        {group.status === 'drawn' && !group.archived ? (
          <button
            type="button"
            className="button secondary"
            disabled={busy}
            onClick={() =>
              setConfirmation({
                message: m.resetConfirm,
                action: m.reset,
                danger: true,
                onConfirm: () => void run(() => resetDraw(supabase, groupId)),
              })
            }
          >
            {m.reset}
          </button>
        ) : null}
        <button
          type="button"
          className="link-button"
          disabled={busy}
          onClick={() =>
            setConfirmation({
              message: m.deleteConfirm,
              action: m.deleteGroup,
              danger: true,
              onConfirm: () => void removeGroup(),
            })
          }
        >
          {m.deleteGroup}
        </button>
      </div>

      <ConfirmDialog ask={confirmation} onClose={closeDialog} />
    </Layout>
  );
}
