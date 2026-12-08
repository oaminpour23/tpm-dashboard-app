import { describe, expect, it } from 'vitest';
import { initialSheetsState, reduceSheets, type SheetsState } from './sheetsState';
import type { SheetsPayload } from './types';

const payload = (fetchedAt: string) => ({ fetchedAt, datasets: {} }) as unknown as SheetsPayload;
const ready: SheetsState = { status: 'ready', payload: payload('t1'), error: null, refreshing: false };

describe('reduceSheets', () => {
  it('starts loading with no data', () => {
    expect(initialSheetsState).toEqual({ status: 'loading', payload: null, error: null, refreshing: true });
  });
  it('shows data once the first load succeeds', () => {
    expect(reduceSheets(initialSheetsState, { type: 'success', payload: payload('t1') }))
      .toEqual({ status: 'ready', payload: payload('t1'), error: null, refreshing: false });
  });
  it('keeps the data on screen while refreshing', () => {
    expect(reduceSheets(ready, { type: 'start' })).toEqual({ ...ready, refreshing: true });
  });
  it('keeps the last good data when a refresh fails', () => {
    const next = reduceSheets({ ...ready, refreshing: true }, { type: 'failure', error: "Couldn't read the Jira sheet" });
    expect(next).toEqual({ status: 'error', payload: payload('t1'), error: "Couldn't read the Jira sheet", refreshing: false });
  });
  it('has no data when the first load fails', () => {
    expect(reduceSheets(initialSheetsState, { type: 'failure', error: 'x' }))
      .toEqual({ status: 'error', payload: null, error: 'x', refreshing: false });
  });
  it('clears the error after a later success', () => {
    const failed: SheetsState = { status: 'error', payload: payload('t1'), error: 'x', refreshing: true };
    expect(reduceSheets(failed, { type: 'success', payload: payload('t2') }))
      .toEqual({ status: 'ready', payload: payload('t2'), error: null, refreshing: false });
  });
});
