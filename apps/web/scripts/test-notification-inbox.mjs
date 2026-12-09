import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { resolve, join, dirname, basename } from 'node:path';
import { systemConfigTest } from './system-config-test-runtime.mjs';

await systemConfigTest(async ({ db, require }) => {
  const directory = resolve('.dashboard_test_' + randomBytes(8).toString('hex'));
  assert.equal(dirname(directory), resolve('.')); assert.match(basename(directory), /^\.dashboard_test_[a-f0-9]{16}$/); mkdirSync(directory);
  try {
    const compiled = spawnSync(process.execPath, [require.resolve('typescript/lib/tsc.js'), '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--strict', '--esModuleInterop', '--skipLibCheck', '--rootDir', '.', '--outDir', directory, 'modules/notifications/server/inbox.ts', 'modules/api/server/actions.ts'], { encoding: 'utf8', windowsHide: true });
    assert.equal(compiled.status, 0, compiled.stdout);
    const { getInbox, inboxQuery } = require(join(directory, 'modules/notifications/server/inbox.js'));
    const { runAction } = require(join(directory, 'modules/api/server/actions.js'));
    const a = await db.user.create({ data: { firstName: 'Inbox', lastName: 'A', email: 'inbox-a@test.invalid', passwordHash: '!DISABLED' } });
    const b = await db.user.create({ data: { firstName: 'Inbox', lastName: 'B', email: 'inbox-b@test.invalid', passwordHash: '!DISABLED' } });
    const actor = { id: a.id, firstName: 'Inbox', lastName: 'A', roles: ['RECRUITER'] };
    const own = [];
    for (let i = 0; i < 23; i++) own.push(await db.notification.create({ data: { recipientUserId: a.id, title: `Update ${i}`, message: i === 0 ? 'unique search content' : 'Team update', type: i === 0 ? 'INTERVIEW' : 'ASSIGNMENT', isRead: i === 0 } }));
    const foreign = await db.notification.create({ data: { recipientUserId: b.id, title: 'Private other update', message: 'Not for A' } });
    const query = inboxQuery(new URLSearchParams());
    const first = await getInbox(db, actor, query), second = await getInbox(db, actor, { ...query, page: 2 });
    assert.equal(first.total, 23); assert.equal(first.unread, 22); assert.equal(first.rows.length, 20); assert.equal(second.rows.length, 3);
    assert.equal(first.categories.ALL, 23); assert.equal(first.categories.REQUIREMENTS, 22); assert.equal(first.categories.INTERVIEWS, 1);
    assert.ok(!first.rows.some(x => second.rows.some(y => y.id === x.id)));
    assert.equal((await getInbox(db, actor, { ...query, search: 'unique search' })).total, 1);
    assert.equal((await getInbox(db, actor, { ...query, category: 'INTERVIEWS', status: 'unread' })).total, 0);
    const mark = id => runAction(db, new Request(`http://localhost/api/v1/notifications/${id}/read`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }), actor, ['notifications', String(id), 'read']);
    await assert.rejects(mark(foreign.id), /NOT_FOUND/);
    await mark(own[1].id); assert.equal((await getInbox(db, actor, query)).unread, 21);
    await runAction(db, new Request('http://localhost/api/v1/notifications/read-all', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }), actor, ['notifications', 'read-all']);
    assert.equal((await getInbox(db, actor, query)).unread, 0);
    assert.equal((await db.notification.findUniqueOrThrow({ where: { id: foreign.id } })).isRead, false);
    assert.throws(() => inboxQuery(new URLSearchParams('page=0')));
    assert.throws(() => inboxQuery(new URLSearchParams('category=INVALID')));
    await assert.rejects(getInbox(db, { ...actor, roles: [] }, query), /FORBIDDEN/);
    console.log('PASS: notification recipient isolation, pagination, category counts, message search, read filters and scoped mark-one/mark-all.');
  } finally { rmSync(directory, { recursive: true }); }
});
