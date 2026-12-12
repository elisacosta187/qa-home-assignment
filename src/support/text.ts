/**
 * A partial search term from a name or job title: the first 4 letters of its
 * longest word (the whole word if shorter), e.g. "Software Engineer" -> "Engi".
 */
export function partOf(text: string): string {
  const longestWord = text
    .split(/\s+/)
    .reduce((longest, word) => (word.length > longest.length ? word : longest), '');
  return longestWord.length > 4 ? longestWord.slice(0, 4) : longestWord;
}

export function containsIgnoringCase(text: string, part: string): boolean {
  return text.toLocaleLowerCase().includes(part.toLocaleLowerCase());
}

/** A search text no colleague can match. */
export function unmatchableText(): string {
  return `zqxj${Date.now().toString(36)}`;
}
