export interface FieldOption {
  readonly value: string;
  readonly label: string;
}

export function labelOf(options: readonly FieldOption[], value: unknown): string {
  return options.find((option) => option.value === value)?.label ?? '';
}
