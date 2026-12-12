/** A value that no colleague can have. */
export function unmatchableText(): string {
  return `zqxj${Date.now().toString(36)}`;
}

/** Matches the whole text, whatever the letter case. */
export function exactIgnoringCase(text: string): RegExp {
  return new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i');
}
