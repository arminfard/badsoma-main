import { DurableObject } from 'cloudflare:workers';

/** One small SQLite table: how many people pressed "I was there" for each show. */
export class Attendance extends DurableObject {
  private sql = this.ctx.storage.sql;

  constructor(ctx: DurableObjectState, env: unknown) {
    super(ctx, env as never);
    this.sql.exec('CREATE TABLE IF NOT EXISTS attendance (show_id TEXT PRIMARY KEY, n INTEGER NOT NULL)');
  }

  counts(): Record<string, number> {
    const rows = this.sql.exec<{ show_id: string; n: number }>('SELECT show_id, n FROM attendance');
    return Object.fromEntries([...rows].map((row) => [row.show_id, row.n]));
  }

  add(showId: string): number {
    return this.sql
      .exec<{ n: number }>(
        'INSERT INTO attendance VALUES (?, 1) ON CONFLICT (show_id) DO UPDATE SET n = n + 1 RETURNING n',
        showId,
      )
      .one().n;
  }
}
