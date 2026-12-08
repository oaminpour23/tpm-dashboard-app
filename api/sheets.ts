// Vercel function: GET /api/sheets → every dataset from the private source sheets in program.json.
// The service account key comes only from environment variables; it is never logged or returned.
import { JWT } from 'google-auth-library';
import { SAMPLE_ID, SOURCES, type Source } from '../src/config/program.js';
import { normalizeKey, readSheets, SheetReadError, type SheetsError } from '../server/readSheets.js';

/** Google refused the service account sign-in; the message is Google's reason (it never contains the key). */
class SignInError extends Error {}

const SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly';
const json = (body: unknown, status: number) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function GET(_request: Request): Promise<Response> {
  return respond(SOURCES);
}

/** Reads the given sources (program.json's in production; tests pass their own). */
export async function respond(sources: Source[]): Promise<Response> {
  if (sources.every((s) => s.spreadsheetId === SAMPLE_ID)) {
    return json(await readSheets({ getToken: async () => '', fetch, sources }), 200);
  }
  const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const key = process.env.GOOGLE_PRIVATE_KEY;
  if (!email || !key) {
    return json({ error: 'Server is missing its Google settings', sheet: '' } satisfies SheetsError, 500);
  }
  const auth = new JWT({ email, key: normalizeKey(key), scopes: [SCOPE] });
  try {
    const payload = await readSheets({
      sources,
      getToken: async () => {
        try {
          const { token } = await auth.getAccessToken();
          if (!token) throw new Error('Google returned no access token');
          return token;
        } catch (e) {
          throw new SignInError((e as Error).message);
        }
      },
      fetch,
    });
    return json(payload, 200);
  } catch (e) {
    if (e instanceof SheetReadError) {
      console.error(`api/sheets: ${e.message} (${e.detail})`);
      return json({ error: e.message, sheet: e.sheet } satisfies SheetsError, 502);
    }
    if (e instanceof SignInError) {
      console.error(`api/sheets: could not sign in to Google (${e.message})`);
      return json({ error: "Couldn't sign in to Google", sheet: '' } satisfies SheetsError, 502);
    }
    console.error(`api/sheets: unexpected error (${(e as Error).message})`);
    return json({ error: "Couldn't read the sheets", sheet: '' } satisfies SheetsError, 502);
  }
}
