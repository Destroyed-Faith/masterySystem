import { describe, expect, it } from 'vitest';
import { TYHRA_BLOCK_SIZE, TYHRA_CALENDAR } from '../src/calendar/tyhra-calendar-config.js';
import {
  dayIndexFromParts,
  dayOfYearFromDayIndex,
  getDateFromDayIndex,
  getDayIndexFromDate,
  getJournalKeyFromDayIndex,
  getMonthData,
  getWeekdayIndex,
  isVeilDayOfYear,
  yearFromDayIndex,
} from '../src/calendar/tyhra-calendar-service.js';

describe('Tyhra calendar — structure', () => {
  it('has exactly 256 days per year (8 months × 32 days)', () => {
    expect(TYHRA_CALENDAR.daysPerYear).toBe(256);
  });

  it('has exactly 32 eight-day Tides per year', () => {
    expect(TYHRA_CALENDAR.daysPerYear / TYHRA_CALENDAR.daysPerWeek).toBe(32);
    expect(TYHRA_CALENDAR.weeksPerYear).toBe(32);
  });

  it('gives every month 31 normal days before its Veil Day (32 days in all)', () => {
    for (let m = 0; m < TYHRA_CALENDAR.months.length; m++) {
      const meta = getMonthData(m);
      expect(meta.veilDayOfYear - meta.startDayOfYear).toBe(31);
    }
  });

  it('makes the 32nd day of each month its Veil Day', () => {
    for (let m = 0; m < 8; m++) {
      const veilDayOfYear = (m + 1) * TYHRA_BLOCK_SIZE;
      expect(isVeilDayOfYear(veilDayOfYear)).toBe(true);
      expect(isVeilDayOfYear(veilDayOfYear - 1)).toBe(false);
    }
  });
});

describe('Tyhra calendar — landmark dates (year 0)', () => {
  it('day 32 is Ash-Veil', () => {
    const date = getDateFromDayIndex(dayIndexFromParts(0, 32));
    expect(date.type).toBe('veil');
    expect(date.veilDayName).toBe('Ash-Veil');
    expect(date.dayOfMonth).toBeNull();
  });

  it('day 33 is 1 Glasswake', () => {
    const date = getDateFromDayIndex(dayIndexFromParts(0, 33));
    expect(date.type).toBe('month');
    expect(date.monthName).toBe('Glasswake');
    expect(date.dayOfMonth).toBe(1);
  });

  it('day 64 is Mirror-Veil', () => {
    const date = getDateFromDayIndex(dayIndexFromParts(0, 64));
    expect(date.type).toBe('veil');
    expect(date.veilDayName).toBe('Mirror-Veil');
  });

  it('day 256 is Silence-Veil', () => {
    const date = getDateFromDayIndex(dayIndexFromParts(0, 256));
    expect(date.type).toBe('veil');
    expect(date.veilDayName).toBe('Silence-Veil');
  });

  it('day 257 is year 1 day 1 with same weekday as year 0 day 1', () => {
    const y0d1 = getWeekdayIndex(dayIndexFromParts(0, 1));
    const y1d1 = getWeekdayIndex(dayIndexFromParts(1, 1));
    expect(y0d1).toBe(y1d1);
    expect(getDateFromDayIndex(dayIndexFromParts(1, 1)).year).toBe(1);
    expect(getDateFromDayIndex(dayIndexFromParts(1, 1)).dayOfYear).toBe(1);
  });
});

describe('Tyhra calendar — conversions', () => {
  it('round-trips day index through date parts', () => {
    for (const dayIndex of [-512, -1, 0, 1, 255, 256, 31724]) {
      const date = getDateFromDayIndex(dayIndex);
      const back = getDayIndexFromDate({ year: date.year, dayOfYear: date.dayOfYear });
      expect(back).toBe(dayIndex);
    }
  });

  it('never assigns a month day number to veil days', () => {
    for (let doy = 1; doy <= 256; doy++) {
      const date = getDateFromDayIndex(dayIndexFromParts(5, doy));
      if (date.type === 'veil') expect(date.dayOfMonth).toBeNull();
      else expect(date.dayOfMonth).toBeGreaterThanOrEqual(1);
    }
  });

  it('uses distinct journal keys for same month-day in different years', () => {
    const k88 = getJournalKeyFromDayIndex(dayIndexFromParts(88, 17));
    const k89 = getJournalKeyFromDayIndex(dayIndexFromParts(89, 17));
    expect(k88).not.toBe(k89);
  });

  it('handles negative day indices', () => {
    expect(yearFromDayIndex(-1)).toBe(-1);
    expect(dayOfYearFromDayIndex(-1)).toBe(256);
    expect(getDateFromDayIndex(-256).year).toBe(-1);
    expect(getDateFromDayIndex(-256).dayOfYear).toBe(1);
  });

  it('has no leap years — year length is always 256', () => {
    expect(dayIndexFromParts(10, 1) - dayIndexFromParts(9, 1)).toBe(256);
    expect(dayIndexFromParts(0, 256) + 1).toBe(dayIndexFromParts(1, 1));
  });
});

describe('Tyhra calendar — player access', () => {
  it('lets players open the calendar and create or edit day journals', async () => {
    const { canUserOpenCalendar, canUserCreateDayJournals, canUserEditDayJournals } = await import(
      '../src/calendar/tyhra-calendar-settings.js'
    );
    expect(canUserOpenCalendar({ isGM: true })).toBe(true);
    expect(canUserCreateDayJournals({ isGM: true })).toBe(true);
    expect(canUserEditDayJournals({ isGM: true })).toBe(true);
    expect(canUserOpenCalendar({ isGM: false })).toBe(true);
    expect(canUserCreateDayJournals({ isGM: false })).toBe(true);
    expect(canUserEditDayJournals({ isGM: false })).toBe(true);
    expect(canUserOpenCalendar(null as any)).toBe(false);
  });

  it('detects calendar journal payloads from flags', async () => {
    const { isCalendarJournalSource } = await import('../src/calendar/tyhra-calendar-journal-service.js');
    expect(isCalendarJournalSource({ flags: { 'mastery-system': { calendar: { journalKey: 'tyhra:1' } } } })).toBe(
      true,
    );
    expect(isCalendarJournalSource({ flags: { 'mastery-system': {} } })).toBe(false);
    expect(isCalendarJournalSource({ name: 'Notes' })).toBe(false);
  });
});
