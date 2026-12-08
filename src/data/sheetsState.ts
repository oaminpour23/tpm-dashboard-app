import type { SheetsPayload } from './types';

export type SheetsState = {
  status: 'loading' | 'ready' | 'error';
  payload: SheetsPayload | null;
  error: string | null;
  refreshing: boolean;
};

export type SheetsEvent =
  | { type: 'start' }
  | { type: 'success'; payload: SheetsPayload }
  | { type: 'failure'; error: string };

export const initialSheetsState: SheetsState = { status: 'loading', payload: null, error: null, refreshing: true };

/** A failed refresh keeps the last good data on screen, with the error alongside it. */
export function reduceSheets(state: SheetsState, event: SheetsEvent): SheetsState {
  switch (event.type) {
    case 'start':
      return { ...state, refreshing: true };
    case 'success':
      return { status: 'ready', payload: event.payload, error: null, refreshing: false };
    case 'failure':
      return { status: 'error', payload: state.payload, error: event.error, refreshing: false };
  }
}
