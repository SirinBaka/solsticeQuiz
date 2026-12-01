import { downloadBlob } from './exportService';

const BACKUP_KEYS = [
  'ltvquiz_quizzes',
  'ltvquiz_attempts',
  'ltvquiz_documents',
  'ltvquiz_library_folders',
  'ltvquiz_library_resources',
  'ltvquiz_mistakes_v1',
  'ltvquiz_settings',
  'ltvquiz_daily_attendance_v1',
] as const;

export interface SolsticeBackupPayload {
  version: 1;
  exportedAt: string;
  data: Record<string, string | null>;
}

export function createBackupPayload(): SolsticeBackupPayload {
  const data: Record<string, string | null> = {};
  for (const key of BACKUP_KEYS) {
    data[key] = typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
  }
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function exportFullBackupJson(): void {
  const payload = createBackupPayload();
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const dateStr = new Date().toISOString().slice(0, 10);
  downloadBlob(blob, `solsticeQuiz_backup_${dateStr}.json`);
}

export function restoreFromBackupJson(rawText: string): { restoredKeys: number } {
  const parsed = JSON.parse(rawText) as Partial<SolsticeBackupPayload>;
  if (!parsed || parsed.version !== 1 || typeof parsed.data !== 'object' || !parsed.data) {
    throw new Error('File sao lưu không đúng định dạng solsticeQuiz.');
  }

  let restoredKeys = 0;
  for (const key of BACKUP_KEYS) {
    const val = parsed.data[key];
    if (typeof val === 'string') {
      localStorage.setItem(key, val);
      restoredKeys++;
    }
  }
  return { restoredKeys };
}
