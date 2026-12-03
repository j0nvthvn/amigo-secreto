import { strings } from '@amigo/shared/strings';

export interface GroupFieldValues {
  name: string;
  eventDate: string;
  place: string;
  budget: string;
}

/** "15.000" → 15000. Vacío → sin presupuesto. */
export function parseBudget(text: string): number | undefined {
  const digits = text.replace(/\D/g, '');
  return digits ? Number(digits) : undefined;
}

/** Campos del grupo, compartidos entre crear y editar. */
export function GroupFields({
  values,
  onChange,
  minDate,
}: {
  values: GroupFieldValues;
  onChange: (values: GroupFieldValues) => void;
  minDate?: string;
}) {
  const set = (key: keyof GroupFieldValues) => (e: { target: { value: string } }) =>
    onChange({ ...values, [key]: e.target.value });
  return (
    <>
      <label>
        {strings.newGroup.name}
        <input value={values.name} onChange={set('name')} maxLength={60} placeholder={strings.newGroup.namePlaceholder} />
      </label>
      <label>
        {strings.newGroup.date}
        <input type="date" value={values.eventDate} onChange={set('eventDate')} min={minDate} required />
      </label>
      <label>
        {`${strings.newGroup.place} (${strings.common.optional})`}
        <input value={values.place} onChange={set('place')} maxLength={120} />
      </label>
      <label>
        {`${strings.newGroup.budget} (${strings.common.optional})`}
        <input value={values.budget} onChange={set('budget')} inputMode="numeric" maxLength={11} />
      </label>
    </>
  );
}
