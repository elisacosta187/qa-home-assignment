import { APIRequestContext, APIResponse } from '@playwright/test';

export interface Colleague {
  id: number;
  name: string;
  surname: string;
  jobTitle: { id: number; name: string } | null;
}

export interface SearchResult {
  page: number;
  pageSize: number;
  totalElements: number;
  results: Colleague[];
}

/**
 * The endpoint behind the "Search colleagues" page, called with the same parameters as the page.
 * `nameOrRole` is the exception: the endpoint accepts it, but the page has no field that sends it.
 */
export class ColleaguesApi {
  constructor(private readonly request: APIRequestContext) {}

  async search(nameOrRole?: string): Promise<APIResponse> {
    return this.request.get('/api/employees/search', {
      params: {
        page: 0,
        pageSize: 12,
        sortOrder: 'ASC',
        currentRole: 'employee',
        showMe: true,
        ...(nameOrRole === undefined ? {} : { nameOrRole }),
      },
    });
  }
}
