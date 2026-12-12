import path from 'path';

/** Saved session of the Employee user, written by tests/auth.setup.ts. */
export const STORAGE_STATE = path.resolve(__dirname, '../playwright/.auth/employee.json');
