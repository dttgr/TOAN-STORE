const RECENT_SEARCHES_KEY = 'toan_recent_searches';
const MAX_RECENT_SEARCHES = 8;

function normalizeSearchTerm(term: string) {
  return term.trim().replace(/\s+/g, ' ');
}

export function readRecentSearches() {
  if (typeof window === 'undefined') return [];

  try {
    const stored = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    const parsed = stored ? JSON.parse(stored) : [];
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item): item is string => typeof item === 'string')
      .map(normalizeSearchTerm)
      .filter(Boolean)
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

export function addRecentSearch(term: string) {
  if (typeof window === 'undefined') return [];

  const normalized = normalizeSearchTerm(term);
  if (normalized.length < 2) return readRecentSearches();

  const next = [
    normalized,
    ...readRecentSearches().filter((item) => item.toLowerCase() !== normalized.toLowerCase()),
  ].slice(0, MAX_RECENT_SEARCHES);

  window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  return next;
}

export function removeRecentSearch(term: string) {
  if (typeof window === 'undefined') return [];

  const normalized = normalizeSearchTerm(term).toLowerCase();
  const next = readRecentSearches().filter((item) => item.toLowerCase() !== normalized);
  window.localStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
  return next;
}

export function clearRecentSearches() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(RECENT_SEARCHES_KEY);
}
