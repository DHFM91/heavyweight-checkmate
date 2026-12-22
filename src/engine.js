// Chess rules engine and AI with no dependencies and no DOM access.
// Everything lives inside makeEngine() so the source can be inlined in a
// <script> tag or turned into a Web Worker blob with makeEngine.toString().
//
// Squares are 0..63 where 0 = a8 and 63 = h1 (row * 8 + col, row 0 on top).
// Pieces are single characters: 'PNBRQK' white, 'pnbrqk' black, '' empty.
function makeEngine() {
  'use strict';

  var START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

  // ---------------------------------------------------------------------------
  // Geometry tables
  // ---------------------------------------------------------------------------

  // For each square, the squares reachable by one step of each offset.
  function stepTable(offsets) {
    var table = [];
    for (var sq = 0; sq < 64; sq++) {
      var list = [];
      for (var i = 0; i < offsets.length; i++) {
        var r = (sq >> 3) + offsets[i][0], c = (sq & 7) + offsets[i][1];
        if (r >= 0 && r < 8 && c >= 0 && c < 8) list.push(r * 8 + c);
      }
      table.push(list);
    }
    return table;
  }

  // For each square, one array of squares per sliding direction.
  function rayTable(dirs) {
    var table = [];
    for (var sq = 0; sq < 64; sq++) {
      var rays = [];
      for (var i = 0; i < dirs.length; i++) {
        var ray = [];
        var r = (sq >> 3) + dirs[i][0], c = (sq & 7) + dirs[i][1];
        while (r >= 0 && r < 8 && c >= 0 && c < 8) {
          ray.push(r * 8 + c);
          r += dirs[i][0];
          c += dirs[i][1];
        }
        if (ray.length) rays.push(ray);
      }
      table.push(rays);
    }
    return table;
  }

  var ORTHO = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  var DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
  var KNIGHT = stepTable([[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]);
  var KING = stepTable(ORTHO.concat(DIAG));
  var ROOK_RAYS = rayTable(ORTHO);
  var BISHOP_RAYS = rayTable(DIAG);
  // Squares a pawn of the given color attacks from each square.
  var PAWN_ATT = { w: stepTable([[-1, -1], [-1, 1]]), b: stepTable([[1, -1], [1, 1]]) };

  // Castling rights are a 4-bit mask: 1 = K, 2 = Q, 4 = k, 8 = q.
  var CASTLE_CHARS = 'KQkq';
  // Rights that survive when a piece leaves or lands on a square.
  var CASTLE_MASK = [];
  for (var s = 0; s < 64; s++) CASTLE_MASK.push(15);
  CASTLE_MASK[60] = 12; CASTLE_MASK[63] = 14; CASTLE_MASK[56] = 13;
  CASTLE_MASK[4] = 3; CASTLE_MASK[7] = 11; CASTLE_MASK[0] = 7;

  function colorOf(p) { return p === '' ? '' : (p < 'a' ? 'w' : 'b'); }
  function other(color) { return color === 'w' ? 'b' : 'w'; }
  function squareName(sq) { return 'abcdefgh'[sq & 7] + (8 - (sq >> 3)); }
  function squareIndex(name) {
    return (8 - Number(name[1])) * 8 + 'abcdefgh'.indexOf(name[0]);
  }

  // ---------------------------------------------------------------------------
  // Zobrist hashing (used only by the search)
  // ---------------------------------------------------------------------------

  var seed = 0x2545f491;
  function rand32() { // xorshift, fixed seed so hashes are reproducible
    seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5;
    return seed | 0;
  }
  function randPair() { return [rand32(), rand32()]; }
  var Z_PIECE = {};
  'PNBRQKpnbrqk'.split('').forEach(function (p) {
    Z_PIECE[p] = [];
    for (var i = 0; i < 64; i++) Z_PIECE[p].push(randPair());
  });
  var Z_TURN = randPair(), Z_CASTLE = [], Z_EP = [];
  for (var i = 0; i < 16; i++) Z_CASTLE.push(randPair());
  for (var j = 0; j < 8; j++) Z_EP.push(randPair());

  // Is there an enemy pawn standing ready to capture on the en passant square?
  function epCapturable(pos) {
    if (pos.ep < 0) return false;
    var from = PAWN_ATT[other(pos.turn)][pos.ep];
    var pawn = pos.turn === 'w' ? 'P' : 'p';
    for (var i = 0; i < from.length; i++) if (pos.b[from[i]] === pawn) return true;
    return false;
  }

  function computeHash(pos) {
    var h1 = 0, h2 = 0;
    function mix(z) { h1 ^= z[0]; h2 ^= z[1]; }
    for (var sq = 0; sq < 64; sq++) if (pos.b[sq]) mix(Z_PIECE[pos.b[sq]][sq]);
    if (pos.turn === 'b') mix(Z_TURN);
    mix(Z_CASTLE[pos.castle]);
    if (epCapturable(pos)) mix(Z_EP[pos.ep & 7]);
    pos.h1 = h1;
    pos.h2 = h2;
  }

  // ---------------------------------------------------------------------------
  // Internal mutable position
  // ---------------------------------------------------------------------------

  function toPos(state) {
    var castle = 0;
    for (var i = 0; i < 4; i++) if (state.castle.indexOf(CASTLE_CHARS[i]) >= 0) castle |= 1 << i;
    var pos = {
      b: state.b.slice(), turn: state.turn, castle: castle, ep: state.ep,
      half: state.half, wk: state.b.indexOf('K'), bk: state.b.indexOf('k'), h1: 0, h2: 0
    };
    computeHash(pos);
    return pos;
  }

  function isAttacked(b, sq, by) {
    var white = by === 'w';
    var pawn = white ? 'P' : 'p', knight = white ? 'N' : 'n', king = white ? 'K' : 'k';
    var rook = white ? 'R' : 'r', bishop = white ? 'B' : 'b', queen = white ? 'Q' : 'q';
    var i, k, list, rays, ray, p;
    // A pawn of color `by` attacks sq from where the other color's pawn would attack.
    list = PAWN_ATT[white ? 'b' : 'w'][sq];
    for (i = 0; i < list.length; i++) if (b[list[i]] === pawn) return true;
    list = KNIGHT[sq];
    for (i = 0; i < list.length; i++) if (b[list[i]] === knight) return true;
    list = KING[sq];
    for (i = 0; i < list.length; i++) if (b[list[i]] === king) return true;
    rays = ROOK_RAYS[sq];
    for (i = 0; i < rays.length; i++) {
      ray = rays[i];
      for (k = 0; k < ray.length; k++) {
        p = b[ray[k]];
        if (p !== '') { if (p === rook || p === queen) return true; break; }
      }
    }
    rays = BISHOP_RAYS[sq];
    for (i = 0; i < rays.length; i++) {
      ray = rays[i];
      for (k = 0; k < ray.length; k++) {
        p = b[ray[k]];
        if (p !== '') { if (p === bishop || p === queen) return true; break; }
      }
    }
    return false;
  }

  function posInCheck(pos, color) {
    var k = color === 'w' ? pos.wk : pos.bk;
    return k >= 0 && isAttacked(pos.b, k, other(color));
  }

  function mkMove(from, to, piece, captured, capSq, promo, flag) {
    return { from: from, to: to, piece: piece, captured: captured, capSq: capSq, promo: promo, flag: flag };
  }

  // Pseudo-legal moves (may leave the mover's own king in check).
  // With noisyOnly set, only captures and queen promotions are produced.
  function generate(pos, noisyOnly) {
    var b = pos.b, turn = pos.turn, white = turn === 'w', out = [];

    function add(from, to, flag, promo) {
      var t = b[to];
      out.push(mkMove(from, to, b[from], t, t ? to : -1, promo || '', flag || ''));
    }
    function addPawn(from, to, flag) {
      if (to < 8 || to >= 56) {
        add(from, to, flag, 'q');
        if (!noisyOnly) { add(from, to, flag, 'r'); add(from, to, flag, 'b'); add(from, to, flag, 'n'); }
      } else {
        add(from, to, flag);
      }
    }
    function addStep(from, list) {
      for (var i = 0; i < list.length; i++) {
        var t = b[list[i]];
        if (t === '') { if (!noisyOnly) add(from, list[i]); }
        else if (colorOf(t) !== turn) add(from, list[i]);
      }
    }
    function addSlide(from, rays) {
      for (var i = 0; i < rays.length; i++) {
        var ray = rays[i];
        for (var k = 0; k < ray.length; k++) {
          var t = b[ray[k]];
          if (t === '') { if (!noisyOnly) add(from, ray[k]); continue; }
          if (colorOf(t) !== turn) add(from, ray[k]);
          break;
        }
      }
    }

    for (var from = 0; from < 64; from++) {
      var p = b[from];
      if (p === '' || (p < 'a') !== white) continue;
      var type = p.toLowerCase();
      if (type === 'p') {
        var dir = white ? -8 : 8, one = from + dir;
        if (one >= 0 && one < 64 && b[one] === '') {
          if (!noisyOnly || one < 8 || one >= 56) addPawn(from, one);
          var startRow = white ? 6 : 1;
          if (!noisyOnly && (from >> 3) === startRow && b[one + dir] === '') add(from, one + dir, 'double');
        }
        var att = PAWN_ATT[turn][from];
        for (var i = 0; i < att.length; i++) {
          var to = att[i];
          if (b[to] !== '') {
            if (colorOf(b[to]) !== turn) addPawn(from, to);
          } else if (to === pos.ep) {
            var capSq = to - dir;
            if (b[capSq] === (white ? 'p' : 'P'))
              out.push(mkMove(from, to, p, b[capSq], capSq, '', 'ep'));
          }
        }
      } else if (type === 'n') {
        addStep(from, KNIGHT[from]);
      } else if (type === 'b') {
        addSlide(from, BISHOP_RAYS[from]);
      } else if (type === 'r') {
        addSlide(from, ROOK_RAYS[from]);
      } else if (type === 'q') {
        addSlide(from, ROOK_RAYS[from]);
        addSlide(from, BISHOP_RAYS[from]);
      } else {
        addStep(from, KING[from]);
        var home = white ? 60 : 4;
        if (!noisyOnly && from === home) {
          var rights = white ? pos.castle : pos.castle >> 2;
          var enemy = other(turn), rook = white ? 'R' : 'r';
          // King side: squares between are empty; king may not start in,
          // pass through, or land on an attacked square.
          if ((rights & 1) && b[home + 3] === rook && b[home + 1] === '' && b[home + 2] === '' &&
              !isAttacked(b, home, enemy) && !isAttacked(b, home + 1, enemy) && !isAttacked(b, home + 2, enemy))
            add(from, home + 2, 'castleK');
          if ((rights & 2) && b[home - 4] === rook && b[home - 1] === '' && b[home - 2] === '' && b[home - 3] === '' &&
              !isAttacked(b, home, enemy) && !isAttacked(b, home - 1, enemy) && !isAttacked(b, home - 2, enemy))
            add(from, home - 2, 'castleQ');
        }
      }
    }
    return out;
  }

  // Apply a move in place. Returns the data unmake() needs.
  function make(pos, m) {
    var b = pos.b;
    var undo = { castle: pos.castle, ep: pos.ep, half: pos.half, h1: pos.h1, h2: pos.h2 };
    var h1 = pos.h1, h2 = pos.h2;
    function mix(z) { h1 ^= z[0]; h2 ^= z[1]; }

    if (epCapturable(pos)) mix(Z_EP[pos.ep & 7]);
    mix(Z_CASTLE[pos.castle]);

    if (m.captured) { b[m.capSq] = ''; mix(Z_PIECE[m.captured][m.capSq]); }
    var placed = m.promo ? (pos.turn === 'w' ? m.promo.toUpperCase() : m.promo) : m.piece;
    b[m.from] = '';
    b[m.to] = placed;
    mix(Z_PIECE[m.piece][m.from]);
    mix(Z_PIECE[placed][m.to]);

    if (m.flag === 'castleK' || m.flag === 'castleQ') {
      var rf = m.flag === 'castleK' ? m.from + 3 : m.from - 4;
      var rt = m.flag === 'castleK' ? m.from + 1 : m.from - 1;
      var rook = b[rf];
      b[rt] = rook; b[rf] = '';
      mix(Z_PIECE[rook][rf]);
      mix(Z_PIECE[rook][rt]);
    }
    if (m.piece === 'K') pos.wk = m.to;
    else if (m.piece === 'k') pos.bk = m.to;

    pos.castle &= CASTLE_MASK[m.from] & CASTLE_MASK[m.to];
    pos.ep = m.flag === 'double' ? (m.from + m.to) >> 1 : -1;
    pos.half = (m.captured || m.piece === 'P' || m.piece === 'p') ? 0 : pos.half + 1;
    pos.turn = other(pos.turn);

    mix(Z_TURN);
    mix(Z_CASTLE[pos.castle]);
    if (epCapturable(pos)) mix(Z_EP[pos.ep & 7]);
    pos.h1 = h1;
    pos.h2 = h2;
    return undo;
  }

  function unmake(pos, m, undo) {
    var b = pos.b;
    pos.turn = other(pos.turn);
    b[m.from] = m.piece;
    b[m.to] = '';
    if (m.captured) b[m.capSq] = m.captured;
    if (m.flag === 'castleK' || m.flag === 'castleQ') {
      var rf = m.flag === 'castleK' ? m.from + 3 : m.from - 4;
      var rt = m.flag === 'castleK' ? m.from + 1 : m.from - 1;
      b[rf] = b[rt]; b[rt] = '';
    }
    if (m.piece === 'K') pos.wk = m.from;
    else if (m.piece === 'k') pos.bk = m.from;
    pos.castle = undo.castle;
    pos.ep = undo.ep;
    pos.half = undo.half;
    pos.h1 = undo.h1;
    pos.h2 = undo.h2;
  }

  function isLegal(pos, m) {
    var mover = pos.turn;
    var undo = make(pos, m);
    var ok = !posInCheck(pos, mover);
    unmake(pos, m, undo);
    return ok;
  }

  function legalFrom(pos) {
    return generate(pos, false).filter(function (m) { return isLegal(pos, m); });
  }

  // ---------------------------------------------------------------------------
  // Public rules API (states are plain JSON and are never mutated)
  // ---------------------------------------------------------------------------

  function placement(b) {
    var rows = [];
    for (var r = 0; r < 8; r++) {
      var row = '', gap = 0;
      for (var c = 0; c < 8; c++) {
        var p = b[r * 8 + c];
        if (p === '') { gap++; continue; }
        if (gap) { row += gap; gap = 0; }
        row += p;
      }
      rows.push(row + (gap || ''));
    }
    return rows.join('/');
  }

  // Repetition key: the first four FEN fields. The en passant square counts
  // only when an en passant capture is actually legal.
  function positionKey(state) {
    var ep = '-';
    if (state.ep >= 0) {
      var pos = toPos(state);
      var real = generate(pos, true).some(function (m) { return m.flag === 'ep' && isLegal(pos, m); });
      if (real) ep = squareName(state.ep);
    }
    return placement(state.b) + ' ' + state.turn + ' ' + (state.castle || '-') + ' ' + ep;
  }

  function newState(fenString) {
    var parts = (fenString || START_FEN).trim().split(/\s+/);
    var b = [];
    parts[0].split('/').forEach(function (row) {
      row.split('').forEach(function (ch) {
        if (ch >= '1' && ch <= '8') for (var i = 0; i < Number(ch); i++) b.push('');
        else b.push(ch);
      });
    });
    if (b.length !== 64) throw new Error('Bad FEN: ' + fenString);
    var state = {
      b: b,
      turn: parts[1] === 'b' ? 'b' : 'w',
      castle: parts[2] && parts[2] !== '-' ? parts[2] : '',
      ep: parts[3] && parts[3] !== '-' ? squareIndex(parts[3]) : -1,
      half: parts[4] ? Number(parts[4]) : 0,
      full: parts[5] ? Number(parts[5]) : 1,
      hist: []
    };
    state.hist.push(positionKey(state));
    return state;
  }

  function fen(state) {
    return placement(state.b) + ' ' + state.turn + ' ' + (state.castle || '-') + ' ' +
      (state.ep >= 0 ? squareName(state.ep) : '-') + ' ' + state.half + ' ' + state.full;
  }

  function legalMoves(state, from) {
    var moves = legalFrom(toPos(state));
    if (from === undefined || from === null) return moves;
    return moves.filter(function (m) { return m.from === from; });
  }

  // The move must be one returned by legalMoves() for this state.
  function apply(state, move) {
    var pos = toPos(state);
    make(pos, move);
    var castle = '';
    for (var i = 0; i < 4; i++) if (pos.castle & (1 << i)) castle += CASTLE_CHARS[i];
    var next = {
      b: pos.b, turn: pos.turn, castle: castle, ep: pos.ep, half: pos.half,
      full: state.full + (state.turn === 'b' ? 1 : 0), hist: []
    };
    // A capture or pawn move makes every earlier position unreachable.
    next.hist = pos.half === 0 ? [] : state.hist.slice();
    next.hist.push(positionKey(next));
    return next;
  }

  function attackers(state, sq, byColor) {
    var b = state.b, out = [];
    function match(from, types) {
      var p = b[from];
      if (p !== '' && colorOf(p) === byColor && types.indexOf(p.toLowerCase()) >= 0) out.push(from);
    }
    PAWN_ATT[other(byColor)][sq].forEach(function (f) { match(f, 'p'); });
    KNIGHT[sq].forEach(function (f) { match(f, 'n'); });
    KING[sq].forEach(function (f) { match(f, 'k'); });
    [[ROOK_RAYS[sq], 'rq'], [BISHOP_RAYS[sq], 'bq']].forEach(function (pair) {
      pair[0].forEach(function (ray) {
        for (var k = 0; k < ray.length; k++) {
          if (b[ray[k]] !== '') { match(ray[k], pair[1]); break; }
        }
      });
    });
    return out;
  }

  function inCheck(state, color) {
    color = color || state.turn;
    var k = state.b.indexOf(color === 'w' ? 'K' : 'k');
    return k >= 0 && isAttacked(state.b, k, other(color));
  }

  // Neither side can possibly mate: bare kings, a single minor piece,
  // or only bishops that all stand on the same square color.
  function insufficientMaterial(b) {
    var knights = 0, bishops = [0, 0];
    for (var sq = 0; sq < 64; sq++) {
      var p = b[sq];
      if (p === '') continue;
      var t = p.toLowerCase();
      if (t === 'k') continue;
      if (t === 'n') knights++;
      else if (t === 'b') bishops[((sq >> 3) + (sq & 7)) & 1]++;
      else return false;
    }
    var total = bishops[0] + bishops[1];
    if (knights === 0) return bishops[0] === 0 || bishops[1] === 0;
    return knights === 1 && total === 0;
  }

  function status(state) {
    var check = inCheck(state);
    if (legalMoves(state).length === 0) return check ? 'checkmate' : 'stalemate';
    if (insufficientMaterial(state.b)) return 'drawMaterial';
    if (state.half >= 100) return 'draw50';
    var key = state.hist[state.hist.length - 1], seen = 0;
    for (var i = 0; i < state.hist.length; i++) if (state.hist[i] === key) seen++;
    if (seen >= 3) return 'draw3';
    return check ? 'check' : 'play';
  }

  function san(state, move) {
    var text;
    if (move.flag === 'castleK') text = 'O-O';
    else if (move.flag === 'castleQ') text = 'O-O-O';
    else {
      var type = move.piece.toUpperCase();
      text = '';
      if (type === 'P') {
        if (move.captured) text = squareName(move.from)[0];
      } else {
        text = type;
        // Disambiguate when another piece of the same kind can reach the square.
        var rivals = legalMoves(state).filter(function (m) {
          return m.to === move.to && m.piece === move.piece && m.from !== move.from;
        });
        if (rivals.length) {
          var sameFile = rivals.some(function (m) { return (m.from & 7) === (move.from & 7); });
          var sameRank = rivals.some(function (m) { return (m.from >> 3) === (move.from >> 3); });
          var name = squareName(move.from);
          text += !sameFile ? name[0] : (!sameRank ? name[1] : name);
        }
      }
      if (move.captured) text += 'x';
      text += squareName(move.to);
      if (move.promo) text += '=' + move.promo.toUpperCase();
    }
    var next = apply(state, move);
    if (inCheck(next)) text += legalMoves(next).length ? '+' : '#';
    return text;
  }

  // ---------------------------------------------------------------------------
  // Evaluation
  // ---------------------------------------------------------------------------

  var VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };

  // Piece-square tables from White's point of view, a8 first.
  var PST = {
    p: [0, 0, 0, 0, 0, 0, 0, 0,
      50, 50, 50, 50, 50, 50, 50, 50,
      10, 10, 20, 30, 30, 20, 10, 10,
      5, 5, 10, 25, 25, 10, 5, 5,
      0, 0, 0, 20, 20, 0, 0, 0,
      5, -5, -10, 0, 0, -10, -5, 5,
      5, 10, 10, -20, -20, 10, 10, 5,
      0, 0, 0, 0, 0, 0, 0, 0],
    n: [-50, -40, -30, -30, -30, -30, -40, -50,
      -40, -20, 0, 0, 0, 0, -20, -40,
      -30, 0, 10, 15, 15, 10, 0, -30,
      -30, 5, 15, 20, 20, 15, 5, -30,
      -30, 0, 15, 20, 20, 15, 0, -30,
      -30, 5, 10, 15, 15, 10, 5, -30,
      -40, -20, 0, 5, 5, 0, -20, -40,
      -50, -40, -30, -30, -30, -30, -40, -50],
    b: [-20, -10, -10, -10, -10, -10, -10, -20,
      -10, 0, 0, 0, 0, 0, 0, -10,
      -10, 0, 5, 10, 10, 5, 0, -10,
      -10, 5, 5, 10, 10, 5, 5, -10,
      -10, 0, 10, 10, 10, 10, 0, -10,
      -10, 10, 10, 10, 10, 10, 10, -10,
      -10, 5, 0, 0, 0, 0, 5, -10,
      -20, -10, -10, -10, -10, -10, -10, -20],
    r: [0, 0, 0, 0, 0, 0, 0, 0,
      5, 10, 10, 10, 10, 10, 10, 5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      -5, 0, 0, 0, 0, 0, 0, -5,
      0, 0, 0, 5, 5, 0, 0, 0],
    q: [-20, -10, -10, -5, -5, -10, -10, -20,
      -10, 0, 0, 0, 0, 0, 0, -10,
      -10, 0, 5, 5, 5, 5, 0, -10,
      -5, 0, 5, 5, 5, 5, 0, -5,
      0, 0, 5, 5, 5, 5, 0, -5,
      -10, 5, 5, 5, 5, 5, 0, -10,
      -10, 0, 5, 0, 0, 0, 0, -10,
      -20, -10, -10, -5, -5, -10, -10, -20],
    // King in the middlegame: stay home behind the pawns.
    k: [-30, -40, -40, -50, -50, -40, -40, -30,
      -30, -40, -40, -50, -50, -40, -40, -30,
      -30, -40, -40, -50, -50, -40, -40, -30,
      -30, -40, -40, -50, -50, -40, -40, -30,
      -20, -30, -30, -40, -40, -30, -30, -20,
      -10, -20, -20, -20, -20, -20, -20, -10,
      20, 20, 0, 0, 0, 0, 20, 20,
      20, 30, 10, 0, 0, 10, 30, 20],
    // King in the endgame: head for the center.
    e: [-50, -40, -30, -20, -20, -30, -40, -50,
      -30, -20, -10, 0, 0, -10, -20, -30,
      -30, -10, 20, 30, 30, 20, -10, -30,
      -30, -10, 30, 40, 40, 30, -10, -30,
      -30, -10, 30, 40, 40, 30, -10, -30,
      -30, -10, 20, 30, 30, 20, -10, -30,
      -30, -30, 0, 0, 0, 0, -30, -30,
      -50, -30, -30, -30, -30, -30, -30, -50]
  };

  // Score in centipawns from the side to move's point of view.
  function evaluate(pos) {
    var score = 0, heavy = 0;
    for (var sq = 0; sq < 64; sq++) {
      var p = pos.b[sq];
      if (p === '') continue;
      var white = p < 'a', t = p.toLowerCase();
      if (t === 'k') continue;
      // sq ^ 56 mirrors the board vertically for Black.
      var v = VALUE[t] + PST[t][white ? sq : sq ^ 56];
      score += white ? v : -v;
      if (t !== 'p') heavy += VALUE[t];
    }
    var king = heavy <= 2600 ? PST.e : PST.k;
    if (pos.wk >= 0) score += king[pos.wk];
    if (pos.bk >= 0) score -= king[pos.bk ^ 56];
    // With little material left, the stronger side drives the lone king to the
    // edge and brings its own king closer, so that won endings get finished.
    if (heavy <= 1300 && Math.abs(score) >= 400 && pos.wk >= 0 && pos.bk >= 0) {
      var loser = score > 0 ? pos.bk : pos.wk;
      var r = loser >> 3, c = loser & 7;
      var edge = Math.max(3 - r, r - 4) + Math.max(3 - c, c - 4);
      var dist = Math.abs((pos.wk >> 3) - (pos.bk >> 3)) + Math.abs((pos.wk & 7) - (pos.bk & 7));
      var drive = edge * 15 + (14 - dist) * 6;
      score += score > 0 ? drive : -drive;
    }
    return pos.turn === 'w' ? score : -score;
  }

  // ---------------------------------------------------------------------------
  // Search
  // ---------------------------------------------------------------------------

  var MATE = 100000, INF = 1000000, MAX_PLY = 64;
  var TIME_UP = { timeUp: true };

  // Most valuable victim, least valuable attacker; then killers and history.
  function orderMoves(ctx, moves, ply, ttMove) {
    var killers = ctx.killers[ply] || [];
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i], id = m.from * 64 + m.to, score = 0;
      if (ttMove && id === ttMove.id && m.promo === ttMove.promo) score = 1e9;
      else if (m.captured) score = 1e7 + VALUE[m.captured.toLowerCase()] * 10 - VALUE[m.piece.toLowerCase()] / 10;
      else if (m.promo) score = m.promo === 'q' ? 9e6 : -1;
      else if (killers[0] === id) score = 8e6;
      else if (killers[1] === id) score = 7e6;
      else score = ctx.history[id] || 0;
      m.order = score;
    }
    moves.sort(function (a, b) { return b.order - a.order; });
    return moves;
  }

  function tick(ctx) {
    if ((++ctx.nodes & 1023) === 0 && Date.now() > ctx.deadline) throw TIME_UP;
  }

  // Search captures (and all evasions when in check) until the position is calm.
  function quiesce(ctx, alpha, beta, ply) {
    tick(ctx);
    var pos = ctx.pos, mover = pos.turn;
    var check = posInCheck(pos, mover);
    var best = -INF;
    if (!check || ply >= MAX_PLY) {
      best = evaluate(pos);
      if (best >= beta || ply >= MAX_PLY) return best;
      if (best > alpha) alpha = best;
    }
    var moves = orderMoves(ctx, generate(pos, !check), ply, null);
    var legal = 0;
    for (var i = 0; i < moves.length; i++) {
      var undo = make(pos, moves[i]);
      if (posInCheck(pos, mover)) { unmake(pos, moves[i], undo); continue; }
      legal++;
      var score = -quiesce(ctx, -beta, -alpha, ply + 1);
      unmake(pos, moves[i], undo);
      if (score > best) best = score;
      if (score > alpha) alpha = score;
      if (alpha >= beta) break;
    }
    if (check && !legal) return -MATE + ply;
    return best;
  }

  function search(ctx, depth, alpha, beta, ply) {
    var pos = ctx.pos, mover = pos.turn;
    var key = pos.h1 + ':' + pos.h2;
    // Any repeat of an earlier position is scored as a draw.
    if (ctx.seen[key]) return 0;
    var check = posInCheck(pos, mover);
    if (pos.half >= 100 && !check) return 0;
    if (check && ply < MAX_PLY / 2) depth++; // look further when in check
    if (depth <= 0 || ply >= MAX_PLY) return quiesce(ctx, alpha, beta, ply);
    tick(ctx);

    var entry = ctx.tt.get(key), ttMove = null;
    if (entry) {
      ttMove = entry.move;
      if (entry.depth >= depth) {
        // Mate scores are stored relative to the node, not to the root.
        var s = entry.score;
        if (s > MATE - 1000) s -= ply; else if (s < -MATE + 1000) s += ply;
        if (entry.bound === 0) return s;
        if (entry.bound > 0 && s >= beta) return s;
        if (entry.bound < 0 && s <= alpha) return s;
      }
    }

    var moves = orderMoves(ctx, generate(pos, false), ply, ttMove);
    var best = -INF, bestMove = null, legal = 0, startAlpha = alpha;
    ctx.seen[key] = true;
    for (var i = 0; i < moves.length; i++) {
      var m = moves[i];
      var undo = make(pos, m);
      if (posInCheck(pos, mover)) { unmake(pos, m, undo); continue; }
      legal++;
      var score = -search(ctx, depth - 1, -beta, -alpha, ply + 1);
      unmake(pos, m, undo);
      if (score > best) { best = score; bestMove = m; }
      if (score > alpha) alpha = score;
      if (alpha >= beta) {
        if (!m.captured) {
          var id = m.from * 64 + m.to;
          var k = ctx.killers[ply] || (ctx.killers[ply] = []);
          if (k[0] !== id) { k[1] = k[0]; k[0] = id; }
          ctx.history[id] = (ctx.history[id] || 0) + depth * depth;
        }
        break;
      }
    }
    delete ctx.seen[key];
    if (!legal) return check ? -MATE + ply : 0;

    if (ctx.tt.size > 200000) ctx.tt.clear();
    var stored = best;
    if (stored > MATE - 1000) stored += ply; else if (stored < -MATE + 1000) stored -= ply;
    ctx.tt.set(key, {
      depth: depth, score: stored,
      bound: best >= beta ? 1 : (best <= startAlpha ? -1 : 0),
      move: { id: bestMove.from * 64 + bestMove.to, promo: bestMove.promo }
    });
    return best;
  }

  function shuffle(list) {
    for (var i = list.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = list[i]; list[i] = list[j]; list[j] = t;
    }
    return list;
  }

  // Positions already played, so the search can see repetitions coming.
  function seenFromHistory(state) {
    var seen = {};
    // The last entry is the current position, which search() adds itself.
    for (var i = 0; i < state.hist.length - 1; i++) {
      var f = state.hist[i].split(' ');
      var past = toPos(newBare(f));
      seen[past.h1 + ':' + past.h2] = true;
    }
    return seen;
  }

  function newBare(fields) {
    var b = [];
    fields[0].split('').forEach(function (ch) {
      if (ch === '/') return;
      if (ch >= '1' && ch <= '8') for (var i = 0; i < Number(ch); i++) b.push('');
      else b.push(ch);
    });
    return {
      b: b, turn: fields[1], castle: fields[2] === '-' ? '' : fields[2],
      ep: fields[3] === '-' ? -1 : squareIndex(fields[3]), half: 0
    };
  }

  // Skill levels 0 to 5. Level 0 (very easy) does not search; see beginnerMove().
  //   grab     how often it notices something it can win for free
  //   mate     how often it notices a checkmate in one
  //   careful  how often it checks that the square it moves to is safe
  // Levels 1 to 5:
  //   depth  how many moves ahead it looks (captures are always followed to the end)
  //   noise  how fuzzy its judgment is, in hundredths of a pawn
  //   miss   how often it plays a move without checking the reply, the way people hang pieces
  var SKILL = {
    0: { beginner: true, grab: 0.4, mate: 0.2, careful: 0.15, noise: 140 },
    1: { depth: 1, noise: 170, miss: 0.40, time: 900 },
    2: { depth: 2, noise: 90, miss: 0.16, time: 900 },
    3: { depth: 2, noise: 30, miss: 0.05, time: 900 },
    4: { depth: 3, noise: 10, miss: 0.004, time: 1200 },
    5: { depth: 32, noise: 0, miss: 0, time: 1500 }
  };
  // The last move level 0 played for each color, so it does not just take it back.
  var lastEasy = { w: null, b: null };

  // Level 0: a plausible, unambitious move chosen without looking ahead.
  function beginnerMove(pos, moves, skill) {
    var mover = pos.turn, enemy = other(mover);
    var check = posInCheck(pos, mover);
    var queens = pos.b.indexOf(mover === 'w' ? 'q' : 'Q') >= 0;
    var opening = pos.b.filter(function (p) { return p !== '' && p.toLowerCase() !== 'p'; }).length >= 12;
    var careful = Math.random() < skill.careful;
    var last = lastEasy[mover];

    var list = moves.map(function (m) {
      var type = m.piece.toLowerCase(), own = VALUE[type];
      var victim = m.captured ? VALUE[m.captured.toLowerCase()] : 0;
      var undo = make(pos, m);
      var mates = posInCheck(pos, enemy) && !legalFrom(pos).length;
      var attacked = isAttacked(pos.b, m.to, enemy);
      var defended = isAttacked(pos.b, m.to, mover);
      var pawnHit = PAWN_ATT[mover][m.to].some(function (f) { return pos.b[f] === (enemy === 'w' ? 'P' : 'p'); });
      // How the board looks after the move, not counting what was captured.
      var score = -evaluate(pos) - victim + (Math.random() - 0.5) * skill.noise;
      unmake(pos, m, undo);

      var gain = m.captured ? victim - (attacked ? own : 0) : 0;
      if (m.captured) score += 20;
      if (careful && attacked && (!defended || (pawnHit && type !== 'p'))) score -= own - victim;
      // Habits that look silly.
      if (type === 'k' && queens && !check && !m.captured) score += m.flag ? 40 : -150;
      if (type === 'r' && opening && !m.captured) score -= 60;
      if (type === 'q' && opening && !m.captured) score -= 25;
      if (last && !m.captured && m.piece === last.piece && m.from === last.to && m.to === last.from) score -= 120;
      return { m: m, mates: mates, gain: gain, score: score };
    });

    function top(items, key) {
      return items.reduce(function (a, b) { return b[key] > a[key] ? b : a; });
    }
    var mating = list.filter(function (x) { return x.mates; });
    var rest = list.filter(function (x) { return !x.mates; });
    if (mating.length && (!rest.length || Math.random() < skill.mate)) return mating[0].m;

    var winning = rest.filter(function (x) { return x.gain > 0; });
    if (winning.length) {
      if (Math.random() < skill.grab) return top(winning, 'gain').m;
      // It did not notice, so it plays something else if there is anything else.
      var others = rest.filter(function (x) { return x.gain <= 0; });
      if (others.length) rest = others;
    }
    return top(rest, 'score').m;
  }

  // options.timeMs optionally overrides the time budget.
  function best(state, level, options) {
    var pos = toPos(state);
    var moves = shuffle(legalFrom(pos));
    if (!moves.length) return null;
    var skill = SKILL[level] || SKILL[3], noise = skill.noise;
    if (skill.beginner) {
      var easy = moves.length === 1 ? moves[0] : beginnerMove(pos, moves, skill);
      lastEasy[pos.turn] = easy;
      return mkMove(easy.from, easy.to, easy.piece, easy.captured, easy.capSq, easy.promo, easy.flag);
    }
    var maxDepth = skill.depth, budget = (options && options.timeMs) || skill.time;

    // A careless move: judged on how the board looks right after it, ignoring the reply.
    if (Math.random() < skill.miss) {
      var pick = null, top = -INF;
      moves.forEach(function (m) {
        var undo = make(pos, m), v = -evaluate(pos) + (Math.random() - 0.5) * 220;
        unmake(pos, m, undo);
        if (v > top) { top = v; pick = m; }
      });
      return mkMove(pick.from, pick.to, pick.piece, pick.captured, pick.capSq, pick.promo, pick.flag);
    }

    var ctx = {
      pos: pos, tt: new Map(), killers: [], history: {}, nodes: 0,
      deadline: Date.now() + budget, seen: seenFromHistory(state)
    };
    ctx.seen[pos.h1 + ':' + pos.h2] = true;

    orderMoves(ctx, moves, 0, null); // stable sort keeps quiet moves shuffled
    var chosen = moves[0];

    try {
      for (var depth = 1; depth <= maxDepth; depth++) {
        var alpha = -INF, bestNoisy = -INF, iterationBest = null;
        for (var i = 0; i < moves.length; i++) {
          var m = moves[i];
          var undo = make(pos, m);
          // Moves within the noise margin of the best need true scores, so noise can reorder them.
          var score = -search(ctx, depth - 1, -INF, noise ? -(alpha - noise) : -alpha, 1);
          if (insufficientMaterial(pos.b)) score = 0;
          unmake(pos, m, undo);
          var noisy = score + (Math.random() - 0.5) * noise;
          if (noisy > bestNoisy) {
            bestNoisy = noisy;
            iterationBest = m;
            chosen = m; // the previous best is searched first, so this is safe
          }
          if (score > alpha) alpha = score;
        }
        // Search the best move first on the next iteration.
        moves.splice(moves.indexOf(iterationBest), 1);
        moves.unshift(iterationBest);
        if (alpha > MATE - 1000) break; // forced mate found
      }
    } catch (e) {
      if (e !== TIME_UP) throw e;
    }
    // pos may be left mid-search after a timeout; it is a throwaway copy.
    return mkMove(chosen.from, chosen.to, chosen.piece, chosen.captured, chosen.capSq, chosen.promo, chosen.flag);
  }

  return {
    newState: newState,
    fen: fen,
    legalMoves: legalMoves,
    apply: apply,
    inCheck: inCheck,
    attackers: attackers,
    status: status,
    san: san,
    best: best
  };
}

if (typeof module !== 'undefined') module.exports = makeEngine;
