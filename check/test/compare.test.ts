import { describe, expect, it } from 'vitest';
import { compare } from '../src/compare.js';
import type { ScreenState, XrayExchange } from '../src/model.js';

function screen(over: Partial<ScreenState> = {}): ScreenState {
  return {
    path: '/signon',
    title: 'Sign on - CardDemo',
    isScreen: true,
    program: 'COSGN00C',
    transaction: 'CC00',
    message: 'User not found. Try again ...',
    messageKind: 'error',
    cursor: 'USERID',
    fields: { USERID: 'nobody99', PASSWD: '_________' },
    errors: [],
    protectedFields: [],
    inputFields: ['USERID', 'PASSWD'],
    keys: ['ENTER', 'F3'],
    otherKeys: ['F1', 'F2'],
    text: 'Sign on User not found. Try again ...',
    plainText: null,
    ...over,
  };
}

function exchange(requests: XrayExchange['requests']): XrayExchange {
  return { id: 1, at: '', ms: 1, method: 'POST', path: '/signon', status: 200, requests };
}

describe('compare', () => {
  it('finds nothing to report when the page is what the note says', () => {
    const differences = compare(
      { program: 'COSGN00C', message: 'User not found. Try again ...', messageKind: 'error', cursor: 'USERID', fields: { USERID: 'nobody99   ' }, keys: ['F3', 'ENTER'] },
      screen(),
      [],
    );
    expect(differences).toEqual([]);
  });

  it('reports each disagreement with what the note says and what was seen', () => {
    const differences = compare({ message: 'Please enter User ID ...', cursor: 'PASSWD' }, screen(), []);
    expect(differences).toEqual([
      { what: 'message', expected: 'Please enter User ID ...', observed: 'User not found. Try again ...' },
      { what: 'cursor', expected: 'PASSWD', observed: 'USERID' },
    ]);
  });

  it('matches record store requests by operation, file, padded key and outcome', () => {
    const last = [exchange([{ op: 'READ', cluster: 'USRSEC', key: 'NOBODY99', outcome: 'NOT-FOUND' }])];
    expect(compare({ files: [{ op: 'READ', cluster: 'USRSEC', key: 'NOBODY99', outcome: 'NOT-FOUND' }] }, screen(), last)).toEqual([]);
    expect(compare({ files: [{ op: 'READ', cluster: 'USRSEC', key: 'NOBODY99', outcome: 'OK' }] }, screen(), last)).toHaveLength(1);
  });

  it('reads a key from a folded run of sequential reads', () => {
    const last = [exchange([{ op: 'READ-NEXT', cluster: 'TRANSACT', count: 300, firstKey: '0000000000683580', lastKey: '0000000996722787', end: true, outcome: 'OK' }])];
    expect(compare({ files: [{ op: 'READ-NEXT', cluster: 'TRANSACT', key: '0000000000683580' }] }, screen(), last)).toEqual([]);
  });

  it('says when a key press that must change nothing changed a record', () => {
    const last = [exchange([{ op: 'REWRITE', cluster: 'ACCTDAT', key: '00000000002', outcome: 'OK' }])];
    expect(compare({ writesNothing: true }, screen(), last)).toEqual([{ what: 'records changed', expected: 'none', observed: ['REWRITE ACCTDAT 00000000002'] }]);
    expect(compare({ writesNothing: true }, screen(), [exchange([{ op: 'WRITE', cluster: 'USRSEC', key: 'X', outcome: 'DUPLICATE' }])])).toEqual([]);
  });

  it('holds a plain page to its text and refuses a screen in its place', () => {
    const plain = screen({ isScreen: false, program: null, plainText: 'Thank you for using CardDemo application...' });
    expect(compare({ plainText: 'Thank you for using CardDemo application...' }, plain, [])).toEqual([]);
    expect(compare({ plainText: 'Thank you for using CardDemo application...' }, screen(), [])).toHaveLength(1);
  });

  it('checks fields in error as a set and protection field by field', () => {
    const s = screen({ errors: ['PASSWD', 'USERID'], protectedFields: ['USERID'] });
    expect(compare({ errors: ['USERID', 'PASSWD'], protected: ['USERID'], unprotected: ['PASSWD'] }, s, [])).toEqual([]);
    expect(compare({ errors: ['USERID'] }, s, [])).toHaveLength(1);
    expect(compare({ unprotected: ['USERID'] }, s, [])).toHaveLength(1);
  });
});
