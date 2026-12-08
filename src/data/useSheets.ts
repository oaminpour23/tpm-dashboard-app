import { useCallback, useEffect, useReducer, useRef } from 'react';
import { initialSheetsState, reduceSheets, type SheetsState } from './sheetsState';
import type { SheetsError, SheetsPayload } from './types';

/** Reads /api/sheets on mount and on every refresh(); the server reads the sheets fresh each time. */
export function useSheets(): SheetsState & { refresh: () => void } {
  const [state, dispatch] = useReducer(reduceSheets, initialSheetsState);
  const latest = useRef(0);

  const refresh = useCallback(() => {
    const request = ++latest.current;
    dispatch({ type: 'start' });
    fetch('/api/sheets', { cache: 'no-store' })
      .then(async (res) => {
        const body = (await res.json().catch(() => null)) as SheetsPayload | SheetsError | null;
        if (!res.ok || !body || 'error' in body) {
          throw new Error(body && 'error' in body ? body.error : "Couldn't reach the dashboard server");
        }
        return body;
      })
      .then(
        (payload) => { if (request === latest.current) dispatch({ type: 'success', payload }); },
        (e: Error) => {
          if (request !== latest.current) return;
          dispatch({ type: 'failure', error: e instanceof TypeError ? "Couldn't reach the dashboard server" : e.message });
        },
      );
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  return { ...state, refresh };
}
