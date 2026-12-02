import { Suspense } from 'react';
import { headers } from 'next/headers';
import { forbidden } from 'next/navigation';
import { randomUUID } from 'node:crypto';
import { prisma } from '@/server/database/prisma';
import { sessionActor } from '@/modules/system-config/server/auth';
import { systemConfigService } from '@/modules/system-config/server/instance';
import { ConfigError } from '@/modules/system-config/server/catalog';
import ConfigurationPanel from '@/modules/system-config/components/configuration-panel';
export const metadata = { title: 'System configuration · MRAP' };
async function ProtectedConfiguration() {
  const incoming = await headers();
  const request = new Request('http://internal/system-config', { headers: { cookie: incoming.get('cookie') || '' } });
  const actor = await sessionActor(prisma, request, process.env.SESSION_COOKIE_NAME);
  if (!actor?.roles.includes('SUPER_ADMIN')) {
    await systemConfigService.failure({ actor, correlationId: randomUUID() }, new ConfigError('SUPER_ADMIN_REQUIRED', 403));
    forbidden();
  }
  return <ConfigurationPanel administrator={actor.firstName} />;
}
export default function SystemConfigurationPage() { return <Suspense fallback={<main style={{ padding: 48 }}>Verifying access to platform configuration…</main>}><ProtectedConfiguration /></Suspense>; }
