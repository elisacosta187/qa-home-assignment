import { APIResponse } from '@playwright/test';
import { test, expect } from '../src/support/fixtures';
import { Colleague, ColleaguesApi, SearchResult } from '../src/api/ColleaguesApi';
import { unmatchableText } from '../src/support/text';

// The endpoint behind the "Name or role" field, tested on its own: faster than the interface and
// independent of it. Scenarios: features/search-colleagues.feature (interface: search-colleagues.spec.ts)
test.describe('Search colleagues by name or job title (API)', { tag: ['@search', '@api'] }, () => {
  const fields: { field: string; valueOf: (colleague: Colleague) => string | undefined }[] = [
    { field: 'surname', valueOf: (colleague) => colleague.surname },
    { field: 'job title', valueOf: (colleague) => colleague.jobTitle?.name },
  ];

  for (const { field, valueOf } of fields) {
    test(`Part of a ${field} finds the colleague, whatever the letter case`, { tag: '@smoke' }, async ({ colleaguesApi }) => {
      const { id, text } = await test.step(`Take part of the ${field} of a listed colleague`, async () => {
        const { results } = await resultOf(await colleaguesApi.search());
        return firstWith(results, valueOf);
      });

      const found = await test.step(`Search for "${text}"`, async () => resultOf(await colleaguesApi.search(text)));

      await test.step('The colleague is found', () => {
        // Same order as the full list, where they were on the first page: they are on it here too.
        expect(found.results.map((result) => result.id)).toContain(id);
      });

      await test.step('Every result has the text in the name or in the job title', () => {
        const notMatching = found.results.filter((result) => !searchableText(result).includes(text.toLowerCase()));
        expect(notMatching).toEqual([]);
      });
    });
  }

  test('A text that matches nobody returns an empty list', { tag: '@regression' }, async ({ colleaguesApi }) => {
    const found = await resultOf(await colleaguesApi.search(unmatchableText()));
    expect(found).toMatchObject({ totalElements: 0, results: [] });
  });

  test('Without a session the colleagues are not returned', { tag: '@regression' }, async ({ playwright, baseURL }) => {
    const anonymous = await playwright.request.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
    const response = await new ColleaguesApi(anonymous).search();
    expect(response.status()).toBe(401);
    expect(await response.json()).not.toHaveProperty('results');
    await anonymous.dispose();
  });
});

async function resultOf(response: APIResponse): Promise<SearchResult> {
  expect(response.status()).toBe(200);
  return response.json();
}

/** The first colleague who has the value, and a part of it in capital letters. */
function firstWith(results: Colleague[], valueOf: (colleague: Colleague) => string | undefined): { id: number; text: string } {
  for (const colleague of results) {
    const value = valueOf(colleague);
    if (value) return { id: colleague.id, text: value.slice(0, -1).trim().toUpperCase() };
  }
  throw new Error('No listed colleague has the value to search for');
}

function searchableText({ name, surname, jobTitle }: Colleague): string {
  return `${name} ${surname} | ${jobTitle?.name ?? ''}`.toLowerCase();
}
