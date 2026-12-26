import { cleanCode, isCode } from '@bm/protocol';
import { createRoom } from './codes.ts';
import type { Env } from './env.ts';
import { allowed } from './guard.ts';

export { QueueObject } from './queue-object.ts';
export { RoomObject } from './room-object.ts';

const json = (body: unknown, status = 200): Response => Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export default {
  async fetch(req, env): Promise<Response> {
    const { pathname } = new URL(req.url);
    if (!pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    if (pathname === '/api/health') return json({ ok: true });
    if (!await allowed(env, req, pathname)) return json({ erro: 'muitas salas em pouco tempo' }, 429);
    if (pathname === '/api/rooms' && req.method === 'POST') return json({ code: await createRoom(env) });
    if (req.headers.get('upgrade')?.toLowerCase() !== 'websocket') return json({ erro: 'não encontrado' }, 404);
    if (pathname === '/api/quick') return env.QUEUE.getByName('fila').fetch(req);
    const code = cleanCode(pathname.match(/^\/api\/room\/([^/]+)$/)?.[1] ?? '');
    if (!isCode(code)) return json({ erro: 'código inválido' }, 400);
    return env.ROOMS.getByName(code).fetch(req);
  },
} satisfies ExportedHandler<Env>;
