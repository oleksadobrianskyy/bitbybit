import { clearSiteStorage } from './storage';

const PARAM = 'resetData';

/**
 * Finds ?resetData=true in the address and removes it. The parameter may stand before the hash
 * (https://…/bitbybit/?resetData=true#/grade/5-6) or inside it (https://…/bitbybit/#/grade/5-6?resetData=true),
 * so it works on every page of the site.
 */
export function takeResetParam(): boolean {
  const url = new URL(window.location.href);
  const [path, query = ''] = url.hash.split('?');
  const hashParams = new URLSearchParams(query);
  const found =
    url.searchParams.get(PARAM) === 'true' || hashParams.get(PARAM) === 'true';
  if (!found) return false;
  url.searchParams.delete(PARAM);
  hashParams.delete(PARAM);
  const rest = hashParams.toString();
  url.hash = rest ? `${path}?${rest}` : path;
  history.replaceState(null, '', url.pathname + url.search + url.hash);
  return true;
}

/* This module is imported first, so the storage is cleared before anything reads it. */
if (takeResetParam()) clearSiteStorage();
