/** O pedaço do limitador da Cloudflare que o servidor usa. A contagem é por local da Cloudflare e aproximada. */
export interface Limiter { limit(o: { key: string }): Promise<{ success: boolean }> }
export interface Limiters { CREATE_LIMIT: Limiter; CONNECT_LIMIT: Limiter }

/** Quantas salas e conexões um mesmo endereço pode abrir por minuto. Os números estão em wrangler.jsonc. */
export async function allowed(env: Limiters, req: Request, pathname: string): Promise<boolean> {
  const key = req.headers.get('cf-connecting-ip') ?? 'local';
  const creates = pathname === '/api/rooms' || pathname === '/api/quick';
  if (!creates && !pathname.startsWith('/api/room/')) return true;
  return (await (creates ? env.CREATE_LIMIT : env.CONNECT_LIMIT).limit({ key })).success;
}
