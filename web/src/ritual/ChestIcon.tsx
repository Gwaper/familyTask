/** Coffre en bois dessiné (aucun emoji n'en montre), fermé ou ouvert sur une lumière dorée. */
export function ChestIcon({ open }: { open: boolean }) {
  return (
    <svg className="chest" viewBox="0 0 120 110" aria-hidden="true" stroke="#6b4327" strokeWidth="3" strokeLinejoin="round">
      {open && <path d="M22 56 6 8l30 18L60 2l24 24 30-18-16 48z" fill="#ffe27a" stroke="none" opacity="0.9" />}
      <g transform={open ? 'translate(0 -16) rotate(-14 12 56)' : undefined}>
        <path d="M12 56V44c0-16 12-24 26-24h44c14 0 26 8 26 24v12z" fill="#b97f45" />
        <path d="M30 22v34M90 22v34" stroke="#e9b949" strokeWidth="8" />
      </g>
      <rect x="12" y="56" width="96" height="46" rx="6" fill="#a66c36" />
      <path d="M30 57v44M90 57v44" stroke="#e9b949" strokeWidth="8" />
      <rect x="50" y="50" width="20" height="24" rx="5" fill="#ffd45e" />
      <circle cx="60" cy="60" r="3.500" fill="#6b4327" stroke="none" />
    </svg>
  );
}
