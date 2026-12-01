import { describe, expect, it } from 'vitest';
import type { Attempt } from '@ltvquiz/shared';
import { getExamScheduleState, hasExceededMaxAttempts } from './examScheduleHelper';

describe('examScheduleHelper', () => {
  it('detects before_open, open, and closed schedule states', () => {
    const openAt = '2026-12-01T10:00:00.000Z';
    const closeAt = '2026-12-01T11:00:00.000Z';

    const before = getExamScheduleState(
      { openAt, closeAt },
      new Date('2026-12-01T09:50:00.000Z').getTime()
    );
    expect(before.status).toBe('before_open');
    expect(before.remainingToOpenMs).toBe(10 * 60 * 1000);

    const open = getExamScheduleState(
      { openAt, closeAt },
      new Date('2026-12-01T10:30:00.000Z').getTime()
    );
    expect(open.status).toBe('open');

    const closed = getExamScheduleState(
      { openAt, closeAt },
      new Date('2026-12-01T11:05:00.000Z').getTime()
    );
    expect(closed.status).toBe('closed');
  });

  it('enforces maxAttempts per student name and class', () => {
    const attempts = [
      { id: '1', studentName: 'Nguyễn Văn A', studentClass: '12A1' },
      { id: '2', studentName: 'nguyễn văn a', studentClass: '12a1' },
      { id: '3', studentName: 'Trần Thị B', studentClass: '12A1' },
    ] as Attempt[];

    const resA = hasExceededMaxAttempts(
      {
        settings: {
          timeLimit: 0,
          allowReview: true,
          showResults: 'immediately',
          shuffleQuestions: false,
          shuffleOptions: false,
          maxAttempts: 2,
        },
      },
      attempts,
      'Nguyễn Văn A',
      '12A1'
    );
    expect(resA.exceeded).toBe(true);
    expect(resA.usedCount).toBe(2);

    const resB = hasExceededMaxAttempts(
      {
        settings: {
          timeLimit: 0,
          allowReview: true,
          showResults: 'immediately',
          shuffleQuestions: false,
          shuffleOptions: false,
          maxAttempts: 2,
        },
      },
      attempts,
      'Trần Thị B',
      '12A1'
    );
    expect(resB.exceeded).toBe(false);
    expect(resB.usedCount).toBe(1);
  });
});
