/**
 * The closed text of a multiple Select: the chosen labels in choice order as
 * a short list ("Bug, Docs" / "Bug, Docs, and Ops" by locale), or empty.
 */
export function summarizeSelection(
  labels: readonly string[],
  locale?: string,
): string {
  if (labels.length === 0) return '';
  try {
    return new Intl.ListFormat(locale, { type: 'unit', style: 'short' }).format(
      labels,
    );
  } catch {
    return labels.join(', ');
  }
}

/** Append the selected choice names when they add detail or the trigger hides its value. */
export function selectionName(
  base: string | undefined,
  chosen: readonly { label: string; ariaLabel?: string }[],
  iconOnly: boolean,
): string | undefined {
  if (!iconOnly && !chosen.some(({ ariaLabel }) => ariaLabel)) return base;
  const summary = summarizeSelection(
    chosen.map(({ label, ariaLabel }) => ariaLabel ?? label),
  );
  if (!summary) return base;
  return base ? `${base}: ${summary}` : summary;
}
