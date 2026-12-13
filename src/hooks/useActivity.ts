import { useState, useEffect } from 'react';
import type { NoteItem } from './useNotes';

const ACTIVITY_KEY = 'activity_refresh_log';

const readLog = (): Record<string, number> => {
  try {
    const saved = localStorage.getItem(ACTIVITY_KEY);
    return saved ? JSON.parse(saved) : {};
  } catch {
    return {};
  }
};

const dateKey = (ts: number): string => {
  const d = new Date(ts);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0')
  ].join('-');
};

export const useActivity = (notes: NoteItem[]) => {
  const [refreshLog, setRefreshLog] = useState<Record<string, number>>(readLog);

  useEffect(() => {
    const sync = () => setRefreshLog(readLog());
    window.addEventListener('activityLogUpdated', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('activityLogUpdated', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  // Merge refresh activity with note activity into one day -> count map.
  const activityMap: Record<string, number> = { ...refreshLog };
  notes.forEach((note) => {
    if (note.createdAt) {
      const key = dateKey(note.createdAt);
      activityMap[key] = (activityMap[key] || 0) + 1;
    }
    if (note.updatedAt && note.updatedAt !== note.createdAt) {
      const key = dateKey(note.updatedAt);
      activityMap[key] = (activityMap[key] || 0) + 1;
    }
  });

  return { activityMap };
};
