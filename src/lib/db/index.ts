import { neon, neonConfig } from '@neondatabase/serverless';
import { drizzle, type NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from './schema';

type DB = NeonHttpDatabase<typeof schema>;

function create(): DB {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('DATABASE_URL is not set');

  // Local development against plain Postgres via local-neon-http-proxy
  // (see README → "Run without Neon"). Production always talks to Neon.
  if (url.includes('db.localtest.me')) {
    neonConfig.fetchEndpoint = (host) => `http://${host}:4444/sql`;
  }
  return drizzle(neon(url), { schema });
}

let instance: DB | undefined;

// Created on first use, so `next build` doesn't need a database.
export const db = new Proxy({} as DB, {
  get(_target, prop) {
    instance ??= create();
    return Reflect.get(instance, prop, instance);
  },
});
