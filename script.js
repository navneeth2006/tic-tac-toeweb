/* Tic Tac Toe - Neon Dopamine Edition
   script.js
   Includes:
   - Particle background (Performance / Dopamine modes)
   - Game logic: AI (Minimax) + 2-player
   - Scoreboard, Coach hint, Reset
*/

// ---------------------------
// DOM & state
// ---------------------------
const BOARD_EL = document.getElementById('board');
const MODE_SELECT = document.getElementById('mode-select');
const RESET_BTN = document.getElementById('reset-btn');
const HINT_BTN = document.getElementById('hint-btn');
const PERF_BTN = document.getElementById('perf-btn');
const DOPA_BTN = document.getElementById('dopa-btn');
const STATUS = document.getElementById('status');
const SCORE_HUMAN = document.getElementById('score-human');
const SCORE_AI = document.getElementById('score-ai');

let board = Array(9).fill('');
const HUMAN = 'X', AI = 'O';
let current = HUMAN;
let mode = MODE_SELECT.value; // ai or p2
let scores = {human:0, ai:0};
let locked = false;
let particleMode = 'performance'; // or 'dopamine'

// ---------------------------
// Render board & cells
// ---------------------------
function makeCell(i){
  const el = document.createElement('div');
  el.className = 'cell empty';
  el.setAttribute('data-i', i);
  el.setAttribute('role', 'button');
  el.addEventListener('click', ()=> onCellClick(i));
  const mark = document.createElement('div');
  mark.className = 'mark';
  el.appendChild(mark);
  return el;
}

function renderBoard(){
  BOARD_EL.innerHTML = '';
  board.forEach((v,i)=>{
    const c = makeCell(i);
    if(v){
      c.classList.remove('empty');
      c.classList.add(v === 'X' ? 'x' : 'o');
      c.querySelector('.mark').textContent = v;
      // show animation
      setTimeout(()=> c.querySelector('.mark').classList.add('show'), 20);
    }
    BOARD_EL.appendChild(c);
  });
}

// ---------------------------
// Helpers: win detection
// ---------------------------
const WINSETS = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function checkWinner(b){
  for(const s of WINSETS){
    const [a,b2,c] = s;
    if(b[a] && b[a] === b[b2] && b[a] === b[c]) return b[a];
  }
  if(b.every(Boolean)) return 'Draw';
  return null;
}
function winningLine(b){
  for(const s of WINSETS){
    const [a,b2,c] = s;
    if(b[a] && b[a] === b[b2] && b[a] === b[c]) return s;
  }
  return null;
}

// ---------------------------
// Minimax AI (optimal)
// ---------------------------
function minimax(newBoard, player){
  const winner = checkWinner(newBoard);
  if(winner === AI) return {score: 1};
  if(winner === HUMAN) return {score: -1};
  if(winner === 'Draw') return {score: 0};

  const moves = [];
  for(let i=0;i<9;i++){
    if(!newBoard[i]){
      const move = {index: i};
      newBoard[i] = player;
      const res = minimax(newBoard, player === AI ? HUMAN : AI);
      move.score = res.score;
      newBoard[i] = '';
      moves.push(move);
    }
  }

  let best;
  if(player === AI){
    let bestScore = -Infinity;
    for(const m of moves) if(m.score > bestScore){ bestScore = m.score; best = m; }
  } else {
    let bestScore = Infinity;
    for(const m of moves) if(m.score < bestScore){ bestScore = m.score; best = m; }
  }
  return best || {score:0};
}

// ---------------------------
// Game flow
// ---------------------------
function setStatus(text){ STATUS.textContent = text; }
function updateScores(){ SCORE_HUMAN.textContent = scores.human; SCORE_AI.textContent = scores.ai; }

function onCellClick(i){
  if(locked) return;
  if(board[i]) return;
  if(mode === 'ai' && current !== HUMAN) return;

  placeMove(i, current);
  renderBoard();
  triggerPop(i, current);

  const winner = checkWinner(board);
  if(winner){ finishGame(winner); return; }

  current = current === HUMAN ? AI : HUMAN;
  if(mode === 'ai' && current === AI){
    setStatus('AI thinking…');
    locked = true;
    setTimeout(()=>{
      const mv = minimax(board.slice(), AI);
      if(mv && typeof mv.index === 'number'){ placeMove(mv.index, AI); triggerPop(mv.index, AI); }
      renderBoard();
      const w = checkWinner(board);
      if(w) finishGame(w);
      current = HUMAN;
      setStatus('Your turn');
      locked = false;
    }, 180);
  } else {
    setStatus((current === HUMAN) ? 'Your turn (X)' : 'Player 2 (O) turn');
  }
}

function placeMove(i, player){
  board[i] = player;
}

// finish
function finishGame(winner){
  renderBoard();
  locked = true;
  if(winner === 'Draw'){
    flashStatus("It's a draw!");
    pulseBackground('draw');
  } else {
    flashStatus((winner === HUMAN) ? 'You win! 🎉' : (mode==='ai' ? 'AI wins!' : 'Player 2 wins!'));
    if(winner === HUMAN) scores.human++;
    else scores.ai++;
    pulseBackground('win');
    highlightWinning(winningLine(board));
  }
  updateScores();
}

function flashStatus(text){
  STATUS.classList.add('flash');
  setStatus(text);
  setTimeout(()=> STATUS.classList.remove('flash'), 1200);
}

function highlightWinning(line){
  if(!line) return;
  line.forEach(i=>{
    const el = BOARD_EL.querySelector(`.cell[data-i="${i}"]`);
    if(el) el.style.boxShadow = '0 0 40px rgba(0,240,255,0.08), 0 0 80px rgba(255,47,161,0.06)';
  });
}

// coach hint
function coachHint(){
  const hint = minimax(board.slice(), HUMAN);
  if(!hint || typeof hint.index !== 'number'){ setStatus('No hint'); return; }
  const pos = hint.index;
  setStatus(`Coach: consider cell ${pos+1}`);
  const el = BOARD_EL.querySelector(`.cell[data-i="${pos}"]`);
  if(el){
    el.animate([{boxShadow: '0 0 6px rgba(0,240,255,0.06)'},{boxShadow:'0 0 28px rgba(0,240,255,0.18)'}], {duration:700, iterations:1});
  }
}

// reset
function resetGame(full=false){
  board = Array(9).fill('');
  current = HUMAN;
  locked = false;
  renderBoard();
  setStatus(mode === 'ai' ? 'Your turn (X)' : 'Player 1 (X)');
  if(full){ scores = {human:0, ai:0}; updateScores(); }
}

// popup particle on moves (small burst)
function triggerPop(i, player){
  const cell = BOARD_EL.querySelector(`.cell[data-i="${i}"]`);
  if(!cell) return;
  const rect = cell.getBoundingClientRect();
  const fx = document.getElementById('fx');
  const dot = document.createElement('div');
  dot.style.position='absolute';
  dot.style.pointerEvents='none';
  dot.style.left = (rect.left + rect.width/2) + 'px';
  dot.style.top = (rect.top + rect.height/2) + 'px';
  dot.style.width='8px'; dot.style.height='8px'; dot.style.borderRadius='6px';
  dot.style.background = player === HUMAN ? 'radial-gradient(circle, rgba(0,240,255,0.9), rgba(0,120,255,0.4))' : 'radial-gradient(circle, rgba(255,47,161,0.95), rgba(255,47,161,0.3))';
  dot.style.transform = 'translate(-50%,-50%) scale(0.2)';
  dot.style.zIndex = 10;
  document.body.appendChild(dot);
  dot.animate([{transform:'translate(-50%,-50%) scale(0.2)', opacity:1},{transform:'translate(-50%,-250%) scale(2)', opacity:0}], {duration:700}).onfinish = ()=> dot.remove();
}

// ---------------------------
// UI hooks
// ---------------------------
MODE_SELECT.addEventListener('change', ()=>{
  mode = MODE_SELECT.value;
  resetGame();
});
RESET_BTN.addEventListener('click', ()=> resetGame(true));
HINT_BTN.addEventListener('click', ()=> coachHint());
PERF_BTN.addEventListener('click', ()=> { particleMode='performance'; PERF_BTN.classList.add('active'); DOPA_BTN.classList.remove('active'); initParticles(); });
DOPA_BTN.addEventListener('click', ()=> { particleMode='dopamine'; DOPA_BTN.classList.add('active'); PERF_BTN.classList.remove('active'); initParticles(); });

// ---------------------------
// Particles background (canvas)
// ---------------------------
const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');
let W=0, H=0;
let particles = [];
function resize(){
  W = canvas.width = innerWidth;
  H = canvas.height = innerHeight;
}
window.addEventListener('resize', ()=>{ resize(); initParticles(); });

// particle class
class P {
  constructor(x,y,r,c,vx,vy){
    this.x = x; this.y = y; this.r = r; this.c = c; this.vx = vx; this.vy = vy;
    this.alpha = 0.08 + Math.random()*0.12;
  }
  step(){
    this.x += this.vx; this.y += this.vy;
    if(this.x < -50) this.x = W + 50;
    if(this.x > W + 50) this.x = -50;
    if(this.y < -50) this.y = H + 50;
    if(this.y > H + 50) this.y = -50;
  }
  draw(){
    ctx.beginPath();
    const g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.r*4);
    g.addColorStop(0, this.c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.globalAlpha = this.alpha;
    ctx.fillRect(this.x - this.r*4, this.y - this.r*4, this.r*8, this.r*8);
    ctx.globalAlpha = 1;
  }
}

function initParticles(){
  resize();
  particles = [];
  let count = particleMode === 'performance' ? Math.floor((W*H)/90000) : Math.floor((W*H)/30000);
  count = Math.max(12, Math.min(120, count));
  for(let i=0;i<count;i++){
    const r = (particleMode === 'performance') ? (6 + Math.random()*8) : (10 + Math.random()*18);
    const x = Math.random()*W, y = Math.random()*H;
    const c = Math.random() > 0.5 ? 'rgba(0,240,255,0.08)' : 'rgba(255,47,161,0.08)';
    const vx = (Math.random()*1-0.5)*(particleMode==='performance'?0.3:0.8);
    const vy = (Math.random()*1-0.5)*(particleMode==='performance'?0.2:0.6);
    particles.push(new P(x,y,r,c,vx,vy));
  }
}
let animId = null;
function renderParticles(){
  ctx.clearRect(0,0,W,H);
  // subtle blending
  particles.forEach(p=>{ p.step(); p.draw(); });
  // soft overlay glow near board center
  const rect = BOARD_EL.getBoundingClientRect();
  ctx.save();
  const cx = rect.left + rect.width/2, cy = rect.top + rect.height/2;
  const grd = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rect.width, rect.height));
  grd.addColorStop(0, particleMode==='performance' ? 'rgba(0,0,0,0)' : 'rgba(0,240,255,0.02)');
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0,0,W,H);
  ctx.restore();
  animId = requestAnimationFrame(renderParticles);
}

// small subtle background pulse on win/draw
function pulseBackground(type){
  const root = document.documentElement;
  const el = document.querySelector('.board');
  if(!el) return;
  el.animate([{boxShadow:'0 10px 40px rgba(0,0,0,0.2)'},{boxShadow:'0 30px 140px rgba(0,240,255,0.06)'}], {duration:600, direction:'alternate', iterations:2});
}

// ---------------------------
// boot
// ---------------------------
function boot(){
  // create 9 cells
  renderBoard();
  // set defaults
  updateScores();
  setStatus('Select mode to start');
  initParticles();
  if(animId) cancelAnimationFrame(animId);
  renderParticles();
}
boot();
