import assert from 'node:assert/strict';
import { PrismaClient } from '@prisma/client';
import { loadSystemConfigCore } from './system-config-test-runtime.mjs';
const url = new URL(process.env.DATABASE_URL || ''); assert.equal(decodeURIComponent(url.pathname.slice(1)), 'mra_v3');
const db = new PrismaClient(); const compiled = loadSystemConfigCore();
try { assert.equal((await db.$queryRaw`SELECT DATABASE() AS name`)[0].name, 'mra_v3'); console.log(JSON.stringify(await compiled.core.seedSystemConfig(db))); }
catch (error) { console.error(`Configuration seed failed (${error.code || error.name}); no secrets were printed.`); process.exitCode = 1; }
finally { await db.$disconnect(); compiled.cleanup(); }
