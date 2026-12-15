/** Ícones outline 24px do kit; decorativos, o significado vem sempre do texto. */
function Svg({
  children,
  className = 'size-5',
}: {
  readonly children: React.ReactNode;
  readonly className?: string | undefined;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {children}
    </svg>
  );
}

export function ChevronDownIcon({ className }: { readonly className?: string | undefined }) {
  return (
    <Svg className={className}>
      <path d="m6 9 6 6 6-6" />
    </Svg>
  );
}

export function CheckIcon({ className }: { readonly className?: string | undefined }) {
  return (
    <Svg className={className}>
      <path d="M5 12.5 10 17.5 19 7.5" />
    </Svg>
  );
}
