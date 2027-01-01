// Direkte Verbindung zu Gemini, mit dem eigenen Schlüssel. Er bleibt auf diesem Gerät,
// getrennt von den Modellen, und geht nur an Google.
const KEY = 'steinwerk.gemini', URL = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODELS = ['gemini-helium', 'gemini-3.5-flash-lite']; // das zweite springt ein, wenn das erste nicht geht
/** Nur in der Android-App: Die Browser-Version darf keine fremden Server ansprechen. */
export const possible = () => !!window.Steinwerk;
export const key = () => { try { return localStorage.getItem(KEY) ?? ''; } catch { return ''; } };
export const setKey = (k) => { try { if (k) localStorage.setItem(KEY, k); else localStorage.removeItem(KEY); return true; } catch { return false; } };
const fail = (why) => Object.assign(new Error(why), { shown: true });
async function call(path, body, k, stop) {
  let r; try { r = await fetch(`${URL}${path}`, { method: body ? 'POST' : 'GET', headers: { 'x-goog-api-key': k, ...(body && { 'Content-Type': 'application/json' }) }, ...(body && { body: JSON.stringify(body) }), signal: stop, referrerPolicy: 'no-referrer' }); } catch (e) { if (stop?.aborted) throw e; throw fail('Ich erreiche Google gerade nicht. Hast du Internet?'); }
  const d = await r.json().catch(() => ({})); if (r.ok) return d;
  const e = [d].flat()[0]?.error ?? {}, bad = JSON.stringify(e.details ?? '').includes('API_KEY') || r.status === 401, check = /VERIFICATION_REQUIRED|must be verified/.test(JSON.stringify(e));
  throw Object.assign(fail(bad ? 'Google nimmt diesen Schlüssel nicht an. Kopier ihn noch einmal vollständig.' : check ? 'Google will dein Konto erst bestätigen. Öffne aistudio.google.com/projects und tippe dort auf „Verify project“.' : r.status === 429 ? 'Dein Kontingent bei Google ist gerade aufgebraucht. Versuch es später noch einmal.' : r.status >= 500 ? 'Gemini ist gerade überlastet. Versuch es gleich noch einmal.' : `Google hat abgelehnt: ${String(e.message ?? r.status).slice(0, 160)}`), { bad, status: r.status });
}
/** Prüft den Schlüssel, ohne etwas zu verbrauchen. */
export const test = (k) => call('?pageSize=1', null, k);
/** Fragt Gemini und gibt den Text zurück. shot: Bild als data-Adresse. deep: lange nachdenken, sonst nur kurz. */
export async function ask(text, { shot, stop, deep } = {}) {
  const parts = [{ text }], img = /^data:(image\/\w+);base64,(.+)$/.exec(shot ?? ''); if (img) parts.push({ inlineData: { mimeType: img[1], data: img[2] } });
  let last; for (const m of MODELS) try {
    const d = await call(`/${m}:generateContent`, { contents: [{ role: 'user', parts }], generationConfig: { thinkingConfig: { thinkingLevel: deep ? 'high' : 'low' } } }, key(), stop), t = (d.candidates?.[0]?.content?.parts ?? []).filter((p) => !p.thought).map((p) => p.text ?? '').join('');
    if (t) return t; throw fail('Gemini hat nichts geantwortet. Formulier deinen Wunsch etwas anders.');
  } catch (e) { last = e; if (stop?.aborted || e.bad || !e.status) throw e; }
  throw last;
}
