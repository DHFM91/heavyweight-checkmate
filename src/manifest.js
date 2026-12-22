// ---------------------------------------------------------------------------
// ANIMATION LIST. Every animation the game can trigger, generated from the rules
// of chess. Each id is also the hook name: CUSTOM['cap.Q.N.ranged'] = async ...
// replaces the placeholder for that one event.
// ---------------------------------------------------------------------------
const ROLES = ['P','N','B','R','Q','K'];
const NAME = {P:'Pawn',N:'Knight',B:'Bishop',R:'Rook',Q:'Queen',K:'King'};
// How each piece can reach a victim. Pawns and kings only ever strike a touching square;
// knights always leap; bishops, rooks and queens need a touching AND an across-the-board attack.
const REACH = {P:['close'],N:['leap'],B:['close','ranged'],R:['close','ranged'],Q:['close','ranged'],K:['close']};
const REACH_NAME = {close:'next to it',ranged:'across the board',leap:'leap',passant:'en passant'};
const OPENING = {P:'flinch',N:'dodge',B:'flinch',R:'brace',Q:'parry',K:'brace'};
const DEATH = {
  P:{P:'spinfall',N:'crumple',B:'crumple',R:'topple',Q:'crumple',K:'crumple'},
  N:{P:'squash',N:'spinfall',B:'launch',R:'shatter',Q:'squash',K:'topple'},
  B:{P:'launch',N:'topple',B:'shatter',R:'shatter',Q:'spinfall',K:'crumple'},
  R:{P:'squash',N:'launch',B:'squash',R:'topple',Q:'launch',K:'topple'},
  Q:{P:'spinfall',N:'shatter',B:'topple',R:'shatter',Q:'crumple',K:'spinfall'},
  K:{P:'launch',N:'crumple',B:'spinfall',R:'shatter',Q:'shatter',K:'crumple'}
};
const DEATH_TEXT = {crumple:'folds to the floor',topple:'falls flat like a tree',spinfall:'spins around and drops',
  launch:'is knocked clean off the board',squash:'is flattened',shatter:'breaks into pieces'};
const STRIKE_TEXT = {'P.close':'two quick jabs','N.leap':'leaps in and slams down','B.close':'wide staff sweep','B.ranged':'casts a bolt',
  'R.close':'two-handed pound','R.ranged':'hurls a block','Q.close':'spinning slash','Q.ranged':'dashes across and cuts','K.close':'slow overhead chop'};
const OPEN_TEXT = {flinch:'flinches',dodge:'dodges the first blow',brace:'blocks the first blow',parry:'parries the first blow'};

function buildManifest(){
  const L=[]; const add=(group,id,name,when,what,tier)=>L.push({group,id,name,when,what,tier});
  const G1='Everyday board life';
  const fid={P:'Looks left and right',N:'Tosses its head and stamps',B:'Leans on the staff',R:'Rolls its shoulders',Q:'Twirls the weapon',K:'Straightens the crown'};
  const mv={P:'Short marching step',N:'Crouch, leap over anything in the way, land',B:'Smooth glide on the diagonal',R:'Heavy stomp in a straight line',Q:'Fast confident stride, any direction',K:'Slow one-square step'};
  ROLES.forEach(r=>add(G1,'idle.'+r,NAME[r]+' idle','Always looping while it waits','Breathing loop',1));
  ROLES.forEach(r=>add(G1,'move.'+r,NAME[r]+(r==='N'?' leap':' walk'),'Any move without a capture',mv[r],1));
  ROLES.forEach(r=>add(G1,'ready.'+r,NAME[r]+' selected','Player picks it up','Snaps to a ready stance, loops',2));
  ROLES.forEach(r=>add(G1,'fidget.'+r,NAME[r]+' fidget','Random, during long thinks',fid[r],3));
  add(G1,'turn','Turn in place','Before every move and fight','Pivot to any of 8 headings (knights need 8 more)',2);
  const G2='Attack building blocks';
  ROLES.forEach(r=>REACH[r].forEach(k=>add(G2,`atk.${r}.${k}`,`${NAME[r]} attack, ${REACH_NAME[k]}`,
    k==='close'?'Victim is on a touching square':k==='leap'?'Every knight capture':'Victim is 2 to 7 squares away',STRIKE_TEXT[r+'.'+k],1)));
  const G3='Defense, defeat and victory blocks';
  ['P','N','B','R','Q'].forEach(r=>add(G3,'def.'+r,NAME[r]+' reacts to attack','Just before it is captured',OPEN_TEXT[OPENING[r]],2));
  Object.keys(DEATH_TEXT).forEach(d=>add(G3,'death.'+d,'Defeat: '+d,'Shared by any victim','Victim '+DEATH_TEXT[d],1));
  ROLES.forEach(r=>add(G3,'win.'+r,NAME[r]+' victory pose','After winning a fight','Short pose on the captured square',2));
  const G4='Capture scenes, every matchup';
  ROLES.forEach(a=>['P','N','B','R','Q'].forEach(v=>REACH[a].forEach(k=>add(G4,`cap.${a}.${v}.${k}`,
    `${NAME[a]} takes ${NAME[v].toLowerCase()}, ${REACH_NAME[k]}`,'Capture',
    `${NAME[v]} ${OPEN_TEXT[k==='leap'?'flinch':OPENING[v]]}; ${NAME[a].toLowerCase()}: ${STRIKE_TEXT[a+'.'+k]}; ${NAME[v].toLowerCase()} ${DEATH_TEXT[DEATH[a][v]]}`,3))));
  add(G4,'cap.P.P.passant','Pawn takes pawn, en passant','En passant','Pawn walks past, turns around and strikes from behind',2);
  const G5='Special moves';
  add(G5,'castle.K','Castling, king side','Castling short','King steps two squares, rook circles around him',2);
  add(G5,'castle.Q','Castling, queen side','Castling long','Same, longer rook run',2);
  ['Q','R','B','N'].forEach(r=>add(G5,'promo.'+r,'Pawn becomes '+NAME[r].toLowerCase(),'Pawn reaches the last rank','Spin, flash, new figure drops in',r==='Q'?1:2));
  add(G5,'refuse','Refuses an order','Player tries an illegal move','Shakes its head',3);
  const G6='Check, checkmate and endings';
  add(G6,'king.check','King in check','King is attacked','Nervous loop until he is safe',1);
  add(G6,'threat','Checking piece threatens','A move gives check','Attacker points its weapon at the king',3);
  ['P','N','B','R','Q'].forEach(a=>REACH[a].forEach(k=>add(G6,`mate.${a}.${k}`,`Checkmate by ${NAME[a].toLowerCase()}, ${REACH_NAME[k]}`,
    'Final move of the game',`${NAME[a]}: ${STRIKE_TEXT[a+'.'+k]}; king ${DEATH_TEXT[DEATH[a].K]}`,a==='Q'?2:3)));
  add(G6,'king.resign','King surrenders','A player resigns','Kneels and lowers his weapon',2);
  add(G6,'draw.stalemate','Stalemate','No legal move, no check','King looks around, nowhere to go',2);
  add(G6,'draw.agree','Draw','Repetition, 50 moves, too few pieces','Both kings lower their weapons',2);
  add(G6,'army.enter','Armies arrive','New game','Pieces drop into place rank by rank',2);
  add(G6,'army.win','Winning army celebrates','After checkmate','Whole side cheers',1);
  add(G6,'army.lose','Losing army gives up','After checkmate','Whole side kneels',2);
  const G7='Effects and camera';
  add(G7,'fx.bolt','Bishop projectile','Bishop attacks across the board','Glowing bolt with a trail',1);
  add(G7,'fx.block','Rook projectile','Rook attacks across the board','Tumbling block on an arc',1);
  add(G7,'fx.trail','Queen dash trail','Queen attacks across the board','Streak of afterimages',2);
  add(G7,'fx.blade','Queen thrown blade','Queen\'s first long-range blow is parried','Spinning blade',3);
  add(G7,'fx.spark','Impact sparks','Every hit or block','Quick burst at the contact point',1);
  add(G7,'fx.shock','Shockwave ring','Knight landing, rook pound','Flat ring spreading on the board',2);
  add(G7,'fx.dust','Dust puff','Falls, leaps, defeated pieces leaving','Soft puff at floor level',2);
  add(G7,'fx.glow','Promotion flash','Promotion','Column of light',2);
  add(G7,'cam.close','Fight camera, close','Fight on touching squares','Swings side-on, near the floor',1);
  add(G7,'cam.wide','Fight camera, long range','Fight across the board','Pulls back to frame both fighters',1);
  add(G7,'cam.turn','Board turns to the next player','Two players on one screen','Half-circle swing around the board after each move',1);
  add(G7,'cam.shake','Screen shake','Heavy hits','Short decaying shake',3);
  return L;
}
if(typeof module!=='undefined')module.exports={buildManifest};
