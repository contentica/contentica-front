import { useEffect, useState } from 'react';
import { api, errorMessage } from './api';
import type { Material, Page } from './api';

async function loadBookmarks(signal: AbortSignal, token: string) {
  const items: Material[] = [];
  while (true) {
    const page = await api<Page<Material>>('/favorites?limit=100&offset=' + items.length, { token, signal });
    items.push(...page.items);
    if (!page.items.length || items.length >= page.total) return items;
  }
}

export function useMaterials(token: string | null) {
  const [bookmarks, setBookmarks] = useState<Map<number, Material>>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    function failed(reason: unknown) {
      if (!signal.aborted) setError(errorMessage(reason));
    }
    if (token) {
      loadBookmarks(signal, token).then(items => {
        if (!signal.aborted) setBookmarks(new Map(items.map(item => [item.id, item])));
      }, failed);
    }
    return () => controller.abort();
  }, [token, attempt]);

  async function toggle(card: Material) {
    if (!token || !bookmarks || busy) return;
    setError('');
    setBusy(true);
    const added = bookmarks.has(card.id);
    try {
      await api('/favorites/' + card.id, { token, method: added ? 'DELETE' : 'PUT' });
      const next = new Map(bookmarks);
      if (added) next.delete(card.id);
      else next.set(card.id, card);
      setBookmarks(next);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      setBusy(false);
    }
  }

  return {
    bookmarks, error, toggle,
    disabled: busy || (!!token && !bookmarks),
    retry() {
      setError('');
      setAttempt(n => n + 1);
    },
  };
}
