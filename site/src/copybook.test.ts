import { describe, expect, it } from 'vitest';
import { decode, parseCopybook, zonedValue } from './copybook';
import { COPYBOOKS, layoutOf } from './copybooks';

describe('parseCopybook', () => {
  it('lays out the account record field by field, 300 bytes in all', () => {
    const layout = parseCopybook(COPYBOOKS.CVACT01Y);
    expect(layout.name).toBe('ACCOUNT-RECORD');
    expect(layout.length).toBe(300);
    const bal = layout.fields.find((f) => f.name === 'ACCT-CURR-BAL');
    expect(bal).toMatchObject({ offset: 12, length: 12, kind: 'number', signed: true, scale: 2, digits: 12 });
    const id = layout.fields[0];
    expect(id).toMatchObject({ name: 'ACCT-ID', offset: 0, length: 11, kind: 'number', signed: false, scale: 0 });
  });

  it('gives each of the six files the record length the notes state', () => {
    expect(layoutOf('USRSEC').length).toBe(80);
    expect(layoutOf('ACCTDAT').length).toBe(300);
    expect(layoutOf('CARDDAT').length).toBe(150);
    expect(layoutOf('CCXREF').length).toBe(50);
    expect(layoutOf('CUSTDAT').length).toBe(500);
    expect(layoutOf('TRANSACT').length).toBe(350);
  });

  it('marks fillers and ignores comment lines and sequence areas', () => {
    const layout = parseCopybook(['      * a comment', '000100 01  R.', '000200     05  A   PIC X(2).', '000300     05  FILLER PIC X(3).'].join('\r\n'));
    expect(layout.fields.map((f) => [f.name, f.offset, f.length, f.filler])).toEqual([
      ['A', 0, 2, false],
      ['FILLER', 2, 3, true],
    ]);
  });
});

describe('zonedValue', () => {
  it('reads the sign from the last byte, as EBCDIC overpunch shows in ISO 8859-1', () => {
    expect(zonedValue('00000001580{', 2, true)).toEqual({ value: '158.00', valid: true });
    expect(zonedValue('0000009190}', 2, true)).toEqual({ value: '-919.00', valid: true });
    expect(zonedValue('0000000067H', 2, true)).toEqual({ value: '6.78', valid: true });
    expect(zonedValue('0000000005N', 2, true)).toEqual({ value: '-0.55', valid: true });
    expect(zonedValue('00000000002', 0, false)).toEqual({ value: '2', valid: true });
  });

  it('flags a field that does not hold a number', () => {
    expect(zonedValue('    ', 0, false).valid).toBe(false);
    expect(zonedValue('12X4', 0, false).valid).toBe(false);
  });
});

describe('decode', () => {
  it('turns a stored account record into named values', () => {
    const record =
      '00000000002' + 'Y' + '00000001580{' + '00000061300{' + '00000054480{' + '2013-06-19' + '2024-08-11' + '2024-08-11' +
      '00000000000{' + '00000000000{' + '22770     ' + '          ' + ' '.repeat(178);
    const fields = decode(layoutOf('ACCTDAT'), record);
    const byName = Object.fromEntries(fields.map((f) => [f.name, f.value]));
    expect(byName['ACCT-ID']).toBe('00000000002');
    expect(byName['ACCT-CURR-BAL']).toBe('158.00');
    expect(byName['ACCT-CREDIT-LIMIT']).toBe('6130.00');
    expect(byName['ACCT-OPEN-DATE']).toBe('2013-06-19');
  });

  it('keeps the raw bytes of every field, so a short record shows what is missing', () => {
    const fields = decode(layoutOf('USRSEC'), 'USER0001LAWRENCE');
    expect(fields[0]).toMatchObject({ name: 'SEC-USR-ID', raw: 'USER0001', value: 'USER0001' });
    expect(fields[1]).toMatchObject({ name: 'SEC-USR-FNAME', raw: 'LAWRENCE' });
    expect(fields[2]?.raw).toBe('');
  });
});
