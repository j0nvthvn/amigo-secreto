import { strings } from '@amigo/shared/strings';
import { useState } from 'react';

/** Abre WhatsApp con el mensaje listo; quien organiza elige a quién mandarlo. */
export function whatsappUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function ShareButtons({ name, message, link }: { name: string; message: string; link: string }) {
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Sin permiso de portapapeles: se muestra el link para copiarlo a mano
      setManual(true);
    }
  };

  return (
    <>
      <a
        className="button small"
        href={whatsappUrl(message)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${strings.manage.whatsapp}: ${name}`}
      >
        {strings.manage.whatsapp}
      </a>
      <button type="button" className="button secondary small" onClick={() => void copy()} aria-label={`${strings.manage.copyLink}: ${name}`}>
        {copied ? strings.manage.copied : strings.manage.copyLink}
      </button>
      {manual ? <input className="manual-link" readOnly value={link} onFocus={(e) => e.target.select()} /> : null}
    </>
  );
}
