import { strings } from '@amigo/shared/strings';
import { useEffect, useRef } from 'react';

export interface Confirmation {
  message: string;
  action: string;
  danger?: boolean;
  onConfirm: () => void;
}

/** Confirmación dentro de la página. Escape y "Cancelar" cierran sin hacer nada. */
export function ConfirmDialog({ ask, onClose }: { ask: Confirmation | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (ask && !dialog.open) dialog.showModal();
    if (!ask && dialog.open) dialog.close();
  }, [ask]);

  return (
    <dialog ref={ref} className="dialog" onClose={onClose} aria-labelledby="confirm-message">
      {ask ? (
        <>
          <p id="confirm-message">{ask.message}</p>
          <div className="actions end">
            <button type="button" className="button secondary" onClick={onClose}>
              {strings.common.cancel}
            </button>
            <button
              type="button"
              className={`button ${ask.danger ? 'danger' : ''}`}
              onClick={() => {
                onClose();
                ask.onConfirm();
              }}
            >
              {ask.action}
            </button>
          </div>
        </>
      ) : null}
    </dialog>
  );
}
