/** Balde de fichas por conexão. */
export class RateLimit {
  private tokens: number;
  private last: number;
  private dropped = 0;
  private readonly perSecond: number;
  private readonly burst: number;
  constructor(now: number, perSecond = 45, burst = 90) {
    this.perSecond = perSecond; this.burst = burst; this.tokens = burst; this.last = now;
  }
  /** 'drop' ignora a mensagem; 'kick' é abuso continuado. */
  take(now: number): 'ok' | 'drop' | 'kick' {
    this.tokens = Math.min(this.burst, this.tokens + ((now - this.last) / 1000) * this.perSecond);
    this.last = now;
    if (this.tokens >= 1) { this.tokens--; if (this.dropped > 0) this.dropped -= 0.5; return 'ok'; }
    return ++this.dropped > 300 ? 'kick' : 'drop';
  }
}
