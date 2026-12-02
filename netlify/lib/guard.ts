// Wraps a function so an unexpected crash returns a readable JSON error (and a log line in Netlify → Functions → Logs)
// instead of a blank 500 that the website can only show as "Something went wrong".
export const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { 'content-type': 'application/json' } })
export function classify(e: any): string {
  const m = String(e?.message || e)
  if (/blobs/i.test(m)) return 'storage'                                   // Netlify Blobs not available for this site
  if (/Could not find the function|does not exist|schema cache/i.test(m)) return 'db_not_migrated'   // SQL files not run in Supabase
  if (/Invalid API key|JWT|apikey/i.test(m)) return 'db_key'               // wrong SUPABASE_SERVICE_ROLE_KEY
  if (/fetch failed|ENOTFOUND|Invalid URL|ECONNREFUSED/i.test(m)) return 'db_url'   // wrong SUPABASE_URL / no internet from function
  if (/db_error_5\d\d/.test(m)) return 'db_unavailable'                  // Supabase down / paused project
  if (e instanceof SyntaxError || /db_bad_response/.test(m)) return 'db_bad_response'
  return 'server'
}
export const guard = (name: string, fn: (req: Request) => Promise<Response>) => async (req: Request): Promise<Response> => {
  try { return await fn(req) } catch (e: any) {
    console.error(`[${name}] failed:`, e?.stack || e)
    return json({ error: 'We could not complete this just now. Please try again in a minute, or WhatsApp us.', code: classify(e) }, 500)
  }
}
