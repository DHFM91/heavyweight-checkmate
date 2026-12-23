// Relay for private two-player games. One Durable Object per game holds the moves and both players' connections.
// It checks every move with the same rules engine the game uses, so neither side can play an illegal one.
import { DurableObject } from 'cloudflare:workers';
import makeEngine from '../../src/engine.js';
const E = makeEngine();

const DAY = 864e5, KEEP_WAITING = 7 * DAY, KEEP_PLAYING = 30 * DAY;
const CODE = /^[a-z2-9]{12}$/, WORD = /^[a-z]{2,20}$/;
const LETTERS = 'abcdefghijkmnpqrstuvwxyz23456789';     // no l, o, 0 or 1; 32 letters, so each random byte maps evenly
const random = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => LETTERS[b & 31]).join('');
const HEAD = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'cache-control': 'no-store' };
const json = (o, status = 200) => Response.json(o, { status, headers: HEAD });

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/v1/')) return env.ASSETS.fetch(req);
    if (req.method === 'OPTIONS') return new Response(null, { headers: HEAD });
    if (url.pathname === '/v1/games' && req.method === 'POST') {
      const { success } = await env.NEW_GAMES.limit({ key: req.headers.get('cf-connecting-ip') || 'local' });
      if (!success) return json({ why: 'busy' }, 429);
      const text = await req.text(); let b = null;
      try { b = text.length < 500 && JSON.parse(text); } catch { }
      if (!b || !WORD.test(b.team) || !WORD.test(b.arena) || !['w', 'b'].includes(b.side)) return json({ why: 'bad request' }, 400);
      const code = random(12);
      return json({ code, key: await env.GAMES.get(env.GAMES.idFromName(code)).create({ team: b.team, arena: b.arena, side: b.side }) });
    }
    const m = url.pathname.match(/^\/v1\/games\/([^/]+)$/);
    if (m && CODE.test(m[1]) && req.headers.get('upgrade') === 'websocket') return env.GAMES.get(env.GAMES.idFromName(m[1])).fetch(req);
    return json({ why: 'not found' }, 404);
  }
};

const other = c => c === 'w' ? 'b' : 'w';
export class Game extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));   // answered without waking the game
    ctx.blockConcurrencyWhile(async () => { this.g = await ctx.storage.get('g') || null; });
  }
  // g: { arena, seats: { w: {key, team} | null, b: ... }, moves: [...], over: {win, why} | null, again: { w, b }, round }
  async create({ team, arena, side }) {
    const key = random(26);
    this.g = { arena, seats: { w: null, b: null, [side]: { key, team } }, moves: [], over: null, again: {}, round: 1 };
    await this.save(KEEP_WAITING); return key;
  }
  async save(keep = KEEP_PLAYING) { await this.ctx.storage.put('g', this.g); await this.ctx.storage.setAlarm(Date.now() + keep); }
  async alarm() { for (const s of this.ctx.getWebSockets()) s.close(4004, 'expired'); await this.ctx.storage.deleteAll(); this.g = null; }

  async fetch() {
    const [client, server] = Object.values(new WebSocketPair());
    if (this.ctx.getWebSockets().length >= 12) { server.accept(); server.close(4008, 'too many'); return new Response(null, { status: 101, webSocket: client }); }
    this.ctx.acceptWebSocket(server); server.serializeAttachment({ seat: null });
    return new Response(null, { status: 101, webSocket: client });
  }
  seatOf(ws) { return (ws.deserializeAttachment() || {}).seat; }
  online(skip) { const o = { w: false, b: false }; for (const s of this.ctx.getWebSockets()) if (s !== skip && s.readyState === 1 && this.seatOf(s)) o[this.seatOf(s)] = true; return o; }
  view(seat, skip) {
    const g = this.g, team = c => g.seats[c] && g.seats[c].team;
    return { t: 'state', you: seat, arena: g.arena, teams: { w: team('w'), b: team('b') }, moves: g.moves.map(({ from, to, promo }) => ({ from, to, promo })), over: g.over, again: g.again, round: g.round, online: this.online(skip) };
  }
  send(ws, o) { try { ws.send(JSON.stringify(o)); } catch { } }
  // News goes to the two players, and to people looking at the link once they have said hello. A connection that has not
  // said hello yet may be a returning player, and must not be told it has no seat.
  all(f, skip, lookers) { for (const s of this.ctx.getWebSockets()) if (s !== skip) { const a = s.deserializeAttachment() || {}; if (a.seat || lookers && a.looking) this.send(s, f(a.seat || null)); } }
  states() { this.all(seat => this.view(seat), null, true); }
  board() { let s = E.newState(); for (const m of this.g.moves) s = E.apply(s, m); return s; }

  async webSocketMessage(ws, text) {
    if (typeof text !== 'string' || text.length > 400) return ws.close(4000, 'bad message');
    let m; try { m = JSON.parse(text); } catch { return ws.close(4000, 'bad message'); }
    if (!m || typeof m !== 'object') return ws.close(4000, 'bad message');
    const g = this.g; if (!g) { this.send(ws, { t: 'gone' }); return ws.close(4004, 'gone'); }
    let seat = this.seatOf(ws);
    if (m.t === 'hello') {                               // a returning player proves who they are; anyone else may look
      const c = typeof m.key === 'string' && ['w', 'b'].find(c => g.seats[c] && g.seats[c].key === m.key);
      if (c) { ws.serializeAttachment({ seat: c }); this.states(); } else { if (!seat) ws.serializeAttachment({ seat: null, looking: true }); this.send(ws, this.view(seat || null)); }
      return;
    }
    if (m.t === 'join') {
      const c = ['w', 'b'].find(c => !g.seats[c]);
      if (seat || !c) return this.send(ws, { t: 'full' });
      if (!WORD.test(m.team)) return this.send(ws, { t: 'no' });
      const key = random(26); g.seats[c] = { key, team: m.team }; ws.serializeAttachment({ seat: c });
      await this.save(); this.send(ws, { t: 'seat', key }); return this.states();
    }
    if (!seat) return this.send(ws, { t: 'no' });
    if (m.t === 'move') {
      const full = g.seats.w && g.seats.b, s = full && !g.over && m.round === g.round && m.n === g.moves.length && this.board();
      const mv = s && s.turn === seat && m.m && Number.isInteger(m.m.from) && E.legalMoves(s, m.m.from).find(x => x.to === m.m.to && (x.promo || null) === (m.m.promo || null));
      if (!mv) return this.send(ws, this.view(seat));    // out of step or illegal: tell them where the game really is
      g.moves.push(mv); const st = E.status(E.apply(s, mv));
      if (st === 'checkmate') g.over = { win: seat, why: 'Checkmate' }; else if (st !== 'play' && st !== 'check') g.over = { win: null, why: st };
      await this.save(); return this.all(() => ({ t: 'move', round: g.round, n: m.n, m: { from: mv.from, to: mv.to, promo: mv.promo } }), ws);
    }
    if (m.t === 'cancel' && !(g.seats.w && g.seats.b)) { await this.ctx.storage.deleteAlarm(); return this.alarm(); }
    if (m.t === 'resign' && !g.over && g.seats.w && g.seats.b) { g.over = { win: other(seat), why: 'Resignation' }; await this.save(); return this.states(); }
    if (m.t === 'again' && g.over) {
      g.again[seat] = true;
      if (g.again.w && g.again.b) { g.seats = { w: g.seats.b, b: g.seats.w }; g.moves = []; g.over = null; g.again = {}; g.round++;   // rematch: swap sides, keep teams
        for (const s of this.ctx.getWebSockets()) { const c = this.seatOf(s); if (c) s.serializeAttachment({ seat: other(c) }); } }
      await this.save(); return this.states();
    }
    this.send(ws, { t: 'no' });
  }
  async webSocketClose(ws, code) { try { ws.close(code === 1005 || code === 1006 ? 1000 : code); } catch { } this.gone(ws); }
  async webSocketError(ws) { this.gone(ws); }
  gone(ws) { if (this.g && this.seatOf(ws)) this.all(() => ({ t: 'online', online: this.online(ws) }), ws); }
}
