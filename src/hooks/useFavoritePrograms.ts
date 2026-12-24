import { useEffect, useState } from 'react';

const STORAGE_KEY = 'contentica:favorite-programs';
const SYNC_EVENT = 'contentica:favorite-programs-changed';

function readIds(): number[] {
try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
} catch {
    return [];
}
}

export function useFavoritePrograms(_userEmail?: string | null) {
    const [ids, setIds] = useState<number[]>(readIds);

    useEffect(() => {
    const sync = () => setIds(readIds());
    window.addEventListener(SYNC_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
    window.removeEventListener(SYNC_EVENT, sync);
    window.removeEventListener('storage', sync);
    };
}, []);

    function toggle(programId: number) {
    const current = readIds();
    const next = current.includes(programId)
    ? current.filter((x) => x !== programId)
    : [...current, programId];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setIds(next);
    window.dispatchEvent(new Event(SYNC_EVENT));
}

    const has = (programId: number) => ids.includes(programId);

    return {
    ids,
    has,
    toggle,
    favoriteProgramIds: ids,
    isFavoriteProgram: has,
    toggleFavoriteProgram: toggle,
};
}
