import type { Material } from '../api';

export const levels = { beginner: 'Junior', intermediate: 'Middle', advanced: 'Senior' };
export const formats = { article: 'Статья', video: 'Видео', course: 'Курс', book: 'Книга' };

export function cardCount(count: number) {
  const end = count % 10;
  const word = count % 100 >= 11 && count % 100 <= 14 ? 'карточек'
    : end === 1 ? 'карточка' : end >= 2 && end <= 4 ? 'карточки' : 'карточек';
  return count + ' ' + word;
}

export function source(card: Material) {
  return new URL(card.url).hostname.replace(/^www\./, '');
}

export function link(route: string, params: URLSearchParams, updates: Record<string, string>) {
  const next = new URLSearchParams(params);
  next.delete('page');
  for (const [key, value] of Object.entries(updates)) {
    if (value) next.set(key, value);
    else next.delete(key);
  }
  return '#' + route + (next.size ? '?' + next : '');
}

export function loginLink() {
  return '#auth?next=' + encodeURIComponent(window.location.hash.slice(1));
}
