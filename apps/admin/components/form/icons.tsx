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

export function EyeIcon({ className }: { readonly className?: string | undefined }) {
  return (
    <Svg className={className}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </Svg>
  );
}

export function EyeOffIcon({ className }: { readonly className?: string | undefined }) {
  return (
    <Svg className={className}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
      <path d="M4 20 20 4" />
    </Svg>
  );
}
