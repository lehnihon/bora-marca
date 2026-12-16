/** Ícone outline 24px (traço 2px), decorativo: o estado aberto/fechado é anunciado pelo <details>. */
export function PlusIcon({ className = 'size-6' }: { readonly className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      className={className}
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}
