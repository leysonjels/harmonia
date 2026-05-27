import { buildApp } from './app';
import { env } from './config/env';
import { healthcheck, pool } from './db/pool';

async function main(): Promise<void> {
  const app = buildApp();
  const ok = await healthcheck();
  if (!ok) {
    console.warn(
      '[server] WARNING: DB healthcheck failed. Did you create the database and run migrations?',
    );
  }
  const server = app.listen(env.port, () => {
    console.log(`[server] Harmonia API listening on http://localhost:${env.port}`);
    console.log(`[server] Environment: ${env.nodeEnv}`);
    console.log(`[server] CORS origins: ${env.cors.origins.join(', ')}`);
  });

  const shutdown = (signal: string) => {
    console.log(`\n[server] received ${signal}, shutting down`);
    server.close(() => {
      pool.end().finally(() => process.exit(0));
    });
  };
  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[server] fatal:', err);
  process.exit(1);
});
