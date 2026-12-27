// Count-only mode: no browser storage or identifiers. Mandatory for public releases; local previews excluded.
export const ENDPOINT = 'https://stats-radiomelio-web.unobex.de/count';
const PATHS = new Set(['/RadioMelio/','/RadioMelio/de/','/RadioMelio/downloads/','/RadioMelio/docs/','/RadioMelio/changelog/','/RadioMelio/support/','/RadioMelio/privacy/','/RadioMelio/credits/','/RadioMelio/legal/']);
export function eligible({enabled, host, path}) {
  return enabled === true && host === 'ingbms.github.io' && PATHS.has(path);
}
export function gcUrl(path) {
  if (!PATHS.has(path) && path !== '/RadioMelio/download/start/') return null;
  const url = new URL(ENDPOINT);
  url.searchParams.set('p', path);
  return url.href;
}
export const REQUEST_OPTIONS = Object.freeze({method:'GET',mode:'no-cors',credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',keepalive:true});
