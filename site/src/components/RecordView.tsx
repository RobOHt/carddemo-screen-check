import { useState } from 'react';
import { decode, type DecodedField } from '../copybook';
import { FILE_COPYBOOK, layoutOf } from '../copybooks';
import { visible } from '../format';

interface Props {
  cluster: string;
  record?: string;
  before?: string;
}

function isBlank(raw: string): boolean {
  return raw.trim() === '';
}

/**
 * A stored record decoded with its copybook: every field with its picture, offset and value. When
 * the request replaced a record, the record before is shown beside it and changed fields are marked.
 */
export function RecordView({ cluster, record, before }: Props) {
  const [raw, setRaw] = useState(false);
  const copybook = FILE_COPYBOOK[cluster];
  if (!copybook) return null;
  const layout = layoutOf(cluster);
  const after = record !== undefined ? decode(layout, record) : undefined;
  const prior = before !== undefined ? decode(layout, before) : undefined;
  const rows: { field: DecodedField; prior?: DecodedField }[] = (after ?? prior ?? []).map((field, i) => ({
    field,
    prior: after && prior ? prior[i] : undefined,
  }));
  const shown = rows.filter((r) => !(r.field.filler && isBlank(r.field.raw) && (!r.prior || isBlank(r.prior.raw))));
  const hiddenFillers = rows.length - shown.length;
  const length = (record ?? before ?? '').length;

  return (
    <div className="record">
      <div className="record-head">
        <span>
          <code>{copybook}</code> layout, {layout.length} bytes{length !== layout.length ? ` (record holds ${length})` : ''}
        </span>
        <button type="button" className="link-button" onClick={() => setRaw(!raw)}>
          {raw ? 'Fields' : 'Bytes'}
        </button>
      </div>
      {raw ? (
        <pre className="record-bytes">
          {[record !== undefined ? ['after', record] : null, before !== undefined ? ['before', before] : null]
            .filter((x): x is [string, string] => x !== null)
            .map(([label, text]) => `${label}:\n${chunk(text)}`)
            .join('\n\n')}
        </pre>
      ) : (
        <table className="record-table">
          <thead>
            <tr>
              <th>Field</th>
              <th>PIC</th>
              <th className="num">At</th>
              {prior && after ? <th>Before</th> : null}
              <th>{prior && after ? 'After' : 'Value'}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map(({ field, prior: p }) => {
              const changed = p !== undefined && p.raw !== field.raw;
              return (
                <tr key={field.name + field.offset} className={changed ? 'changed' : undefined}>
                  <td>
                    <code>{field.name}</code>
                  </td>
                  <td>
                    <code className="muted">{field.pic}</code>
                  </td>
                  <td className="num muted">{field.offset}</td>
                  {p ? <td className="value">{show(p)}</td> : prior && after ? <td /> : null}
                  <td className="value">{show(field)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      {!raw && hiddenFillers > 0 ? <p className="muted small">{hiddenFillers === 1 ? 'The filler is' : 'Fillers are'} all spaces and not shown.</p> : null}
    </div>
  );
}

function show(field: DecodedField) {
  if (!field.valid) {
    return (
      <span className="invalid" title="Not a number as stored">
        <code>{visible(field.raw)}</code>
      </span>
    );
  }
  if (field.kind === 'number') {
    return (
      <span title={`Stored as ${field.raw}`}>
        <code>{field.value}</code>
      </span>
    );
  }
  return <code title={`${field.raw.length} bytes: ${visible(field.raw)}`}>{field.value === '' ? <span className="muted">(spaces)</span> : field.value}</code>;
}

function chunk(text: string): string {
  const lines: string[] = [];
  for (let i = 0; i < text.length; i += 50) {
    lines.push(`${String(i).padStart(3, ' ')}  ${visible(text.slice(i, i + 50))}`);
  }
  return lines.join('\n');
}
