import type { XrayExchange } from './model.js';

/** A client of the x-ray API of a running instance. */
export class Xray {
  constructor(private readonly base: string) {}

  async info(): Promise<Record<string, unknown> & { lastId: number; resetAllowed: boolean }> {
    const r = await fetch(`${this.base}/__xray/api/info`);
    if (!r.ok) throw new Error(`x-ray info answered ${r.status}; is the instance running with carddemo.xray.enabled=true?`);
    return (await r.json()) as Record<string, unknown> & { lastId: number; resetAllowed: boolean };
  }

  async after(id: number): Promise<XrayExchange[]> {
    const r = await fetch(`${this.base}/__xray/api/exchanges?after=${id}`);
    if (!r.ok) throw new Error(`x-ray exchanges answered ${r.status}`);
    return (await r.json()) as XrayExchange[];
  }

  /** Reloads AWS's sample data through the application's own loader. */
  async reset(): Promise<number> {
    const r = await fetch(`${this.base}/__xray/api/reset`, { method: 'POST' });
    if (!r.ok) throw new Error(`x-ray reset answered ${r.status}; start the instance with --carddemo.xray.allow-reset=true`);
    const body = (await r.json()) as { lastId: number };
    return body.lastId;
  }
}
