/**
 * Reads COBOL copybooks of the kind CardDemo's record files use (elementary DISPLAY items: PIC X,
 * PIC 9 and signed zoned decimals) into byte layouts, and decodes stored records with them.
 *
 * The records arrive as the x-ray reports them: one character per byte, ISO 8859-1, which is how
 * the screens' record store keeps AWS's EBCDIC data after translating it character by character.
 * A signed zoned decimal keeps its sign in the zone of its last digit, so after that translation
 * the last byte reads '{' and 'A' to 'I' for +0 to +9, and '}' and 'J' to 'R' for -0 to -9.
 */

export interface FieldLayout {
  name: string;
  level: number;
  pic: string;
  offset: number;
  length: number;
  kind: 'text' | 'number';
  signed: boolean;
  /** Digits after the implied decimal point (V). */
  scale: number;
  /** All digits of a number. */
  digits: number;
  filler: boolean;
}

export interface RecordLayout {
  name: string;
  length: number;
  fields: FieldLayout[];
}

export interface DecodedField extends FieldLayout {
  /** The field's bytes as stored. */
  raw: string;
  /** What the bytes mean: trimmed text, or the number with its sign and decimal point. */
  value: string;
  /** False when a number field holds something that is not a number. */
  valid: boolean;
}

/** The program text of a copybook: comment lines dropped, sequence and indicator areas removed. */
function programText(source: string): string {
  return source
    .split(/\r?\n/u)
    .filter((line) => !(line.length > 6 && (line[6] === '*' || line[6] === '/')))
    .map((line) => (line.length > 7 ? line.slice(7, 72) : ''))
    .join(' ');
}

/** PIC X(08) to XXXXXXXX, S9(10)V99 to S9999999999V99. */
function expand(pic: string): string {
  return pic.replace(/([XA9])\((\d+)\)/gu, (_, symbol: string, count: string) => symbol.repeat(Number(count)));
}

export function parseCopybook(source: string): RecordLayout {
  const statements = programText(source)
    .split(/\.(?:\s|$)/u)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  let name = '';
  const fields: FieldLayout[] = [];
  let offset = 0;
  for (const statement of statements) {
    const words = statement.split(/\s+/u);
    const level = Number(words[0]);
    if (!Number.isInteger(level)) continue;
    const itemName = words[1] ?? 'FILLER';
    const picAt = words.findIndex((w) => w === 'PIC' || w === 'PICTURE');
    if (picAt < 0) {
      if (level === 1) name = itemName;
      continue;
    }
    const pic = words[picAt + 1] ?? '';
    const expanded = expand(pic.toUpperCase());
    const signed = expanded.startsWith('S');
    const length = (expanded.match(/[XA9]/gu) ?? []).length;
    const isNumber = /^S?9+(V9+)?$/u.test(expanded);
    const scale = isNumber && expanded.includes('V') ? expanded.length - expanded.indexOf('V') - 1 : 0;
    fields.push({
      name: itemName,
      level,
      pic,
      offset,
      length,
      kind: isNumber ? 'number' : 'text',
      signed,
      scale,
      digits: isNumber ? length : 0,
      filler: itemName === 'FILLER' || itemName.endsWith('-FILLER'),
    });
    offset += length;
  }
  return { name, length: offset, fields };
}

const POSITIVE = '{ABCDEFGHI';
const NEGATIVE = '}JKLMNOPQR';

/** The value of a zoned decimal field, or valid: false when it does not hold one. */
export function zonedValue(raw: string, scale: number, signed: boolean): { value: string; valid: boolean } {
  if (raw.length === 0) return { value: '', valid: false };
  let digits = raw.slice(0, -1);
  const last = raw.at(-1) ?? '';
  let negative = false;
  if (/^[0-9]$/u.test(last)) {
    digits += last;
  } else if (signed && POSITIVE.includes(last)) {
    digits += String(POSITIVE.indexOf(last));
  } else if (signed && NEGATIVE.includes(last)) {
    digits += String(NEGATIVE.indexOf(last));
    negative = true;
  } else {
    return { value: raw, valid: false };
  }
  if (!/^[0-9]+$/u.test(digits)) return { value: raw, valid: false };
  if (scale === 0 && !signed) return { value: String(BigInt(digits)), valid: true };
  const whole = digits.slice(0, digits.length - scale) || '0';
  const fraction = scale > 0 ? digits.slice(-scale) : '';
  const integer = String(BigInt(whole));
  const text = scale > 0 ? `${integer}.${fraction}` : integer;
  const isZero = /^[0.]+$/u.test(text);
  return { value: negative && !isZero ? `-${text}` : text, valid: true };
}

export function decode(layout: RecordLayout, record: string): DecodedField[] {
  return layout.fields.map((f) => {
    const raw = record.slice(f.offset, f.offset + f.length);
    if (f.kind === 'number') {
      if (raw.length < f.length) return { ...f, raw, value: raw, valid: false };
      // An unsigned PIC 9 field is shown as stored (an account id keeps its leading zeros).
      if (!f.signed && f.scale === 0) return { ...f, raw, value: raw, valid: /^[0-9]+$/u.test(raw) };
      const { value, valid } = zonedValue(raw, f.scale, f.signed);
      return { ...f, raw, value, valid };
    }
    return { ...f, raw, value: raw.replace(/\s+$/u, ''), valid: true };
  });
}
