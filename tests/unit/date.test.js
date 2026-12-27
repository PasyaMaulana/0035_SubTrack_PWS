const { addCycle, addDays, today } = require('../../src/utils/date');

describe('Unit: utils/date', () => {
  describe('addCycle', () => {
    it.each([
      ['2026-01-15', 'BULANAN', 1, '2026-02-15'],
      ['2026-01-15', 'TRIWULAN', 1, '2026-04-15'],
      ['2026-01-15', 'TAHUNAN', 1, '2027-01-15'],
      ['2026-12-10', 'BULANAN', 1, '2027-01-10'],
      ['2026-01-10', 'BULANAN', 3, '2026-04-10'],
    ])('%s + %s x%i = %s', (start, cycle, times, expected) => {
      expect(addCycle(start, cycle, times)).toBe(expected);
    });

    it('tanggal 31 menyesuaikan akhir bulan', () => {
      expect(addCycle('2026-01-31', 'BULANAN')).toBe('2026-02-28');
      expect(addCycle('2028-01-31', 'BULANAN')).toBe('2028-02-29'); // tahun kabisat
      expect(addCycle('2026-01-31', 'BULANAN', 2)).toBe('2026-03-31');
    });
  });

  it('addDays melewati pergantian bulan dan tahun', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
  });

  it('today memakai format YYYY-MM-DD', () => {
    expect(today()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
