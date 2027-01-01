(()=>{'use strict';
const $=id=>document.getElementById(id);
const screen=$('damaScreen');if(!screen)return;

const N=8, ORTHO=[[1,0],[-1,0],[0,1],[0,-1]];
let board=[],turn='r',selected=null,mode='ai',over=false,history=[],thinking=false;
let chain=null,chainMoves=[],aiTimer=null,lastMove=null;
const inside=(r,c)=>r>=0&&r<N&&c>=0&&c<N;
const enemy=(a,b)=>a&&b&&a.c!==b.c;
const copyBoard=b=>b.map(row=>row.map(p=>p?{c:p.c,k:p.k}:null));
const sideName=c=>c==='r'?'سوور':'ڕەش';
function initial(){
 if(aiTimer){clearTimeout(aiTimer);aiTimer=null}
 board=Array.from({length:N},()=>Array(N).fill(null));
 for(let r=1;r<3;r++)for(let c=0;c<N;c++)board[r][c]={c:'b',k:false};
 for(let r=5;r<7;r++)for(let c=0;c<N;c++)board[r][c]={c:'r',k:false};
 turn='r';selected=null;over=false;history=[];thinking=false;chain=null;chainMoves=[];lastMove=null;
 status('نۆرەی سوورە؛ مۆرەیەک هەڵبژێرە.');
 render();
}
function status(s){const el=$('damaStatus');if(el)el.textContent=s}
function forward(p){return p.c==='r'?-1:1}

/* A normal pawn: one square forward or sideways; never backwards or diagonally.
   Captures are one enemy piece in front/left/right, landing exactly one square beyond. */
function pawnMoves(b,r,c){
 const p=b[r][c],out=[];if(!p)return out;
 const dr=forward(p);
 for(const [rr,cc] of [[r+dr,c],[r,c-1],[r,c+1]]){
  if(inside(rr,cc)&&!b[rr][cc])out.push({from:[r,c],to:[rr,cc],cap:[],dir:[rr-r,cc-c]});
 }
 return out;
}
function pawnCaptures(b,r,c,capturedSet){
 const p=b[r][c],out=[];if(!p)return out;
 const dr=forward(p);
 for(const [rr,cc] of [[r+dr,c],[r,c-1],[r,c+1]]){
  const lr=rr+(rr-r),lc=cc+(cc-c);
  if(inside(rr,cc)&&inside(lr,lc)&&enemy(p,b[rr][cc])&&!b[lr][lc]){
   const key=rr+','+cc;
   if(!capturedSet.has(key))out.push({from:[r,c],to:[lr,lc],cap:[[rr,cc]],dir:[rr-r,cc-c]});
  }
 }
 return out;
}

/* Aga (the sole promoted rank): rook-like movement and long-range orthogonal captures.
   During one capture chain it may turn 90 degrees but cannot reverse 180 degrees. */
function agaMoves(b,r,c){
 const p=b[r][c],out=[];if(!p)return out;
 for(const [dr,dc] of ORTHO){
  let rr=r+dr,cc=c+dc;
  while(inside(rr,cc)&&!b[rr][cc]){
   out.push({from:[r,c],to:[rr,cc],cap:[],dir:[dr,dc]});rr+=dr;cc+=dc;
  }
 }
 return out;
}
function agaCaptures(b,r,c,capturedSet,lastDir,visited){
 const p=b[r][c],out=[];if(!p)return out;
 for(const [dr,dc] of ORTHO){
  if(lastDir&&dr===-lastDir[0]&&dc===-lastDir[1])continue;
  let rr=r+dr,cc=c+dc;
  while(inside(rr,cc)&&!b[rr][cc]){rr+=dr;cc+=dc}
  if(!inside(rr,cc)||!enemy(p,b[rr][cc]))continue;
  const key=rr+','+cc;if(capturedSet.has(key))continue;
  let lr=rr+dr,lc=cc+dc;
  while(inside(lr,lc)&&!b[lr][lc]){
   const land=lr+','+lc;
   if(!visited.has(land))out.push({from:[r,c],to:[lr,lc],cap:[[rr,cc]],dir:[dr,dc]});
   lr+=dr;lc+=dc;
  }
 }
 return out;
}
function rawMoves(b,r,c){
 const p=b[r][c];if(!p)return[];
 return p.k?agaMoves(b,r,c):pawnMoves(b,r,c);
}
function rawCaptures(b,r,c,capturedSet=new Set(),lastDir=null,visited=new Set()){
 const p=b[r][c];if(!p)return[];
 return p.k?agaCaptures(b,r,c,capturedSet,lastDir,visited):pawnCaptures(b,r,c,capturedSet);
}
function applyCaptureState(b,m){
 const next=copyBoard(b),[r,c]=m.from,[rr,cc]=m.to,p=next[r][c];
 next[r][c]=null;for(const [cr,ccap] of m.cap)next[cr][ccap]=null;next[rr][cc]=p;
 return next;
}
function bestCaptureDepth(b,r,c,capturedSet=new Set(),lastDir=null,visited=new Set()){
 let best=0;
 for(const m of rawCaptures(b,r,c,capturedSet,lastDir,visited)){
  const next=applyCaptureState(b,m),[rr,cc]=m.to;
  const nextCaptured=new Set(capturedSet);for(const [cr,ccap] of m.cap)nextCaptured.add(cr+','+ccap);
  const nextVisited=new Set(visited);nextVisited.add(rr+','+cc);
  const depth=1+bestCaptureDepth(next,rr,cc,nextCaptured,m.dir,nextVisited);
  if(depth>best)best=depth;
 }
 return best;
}
function captureOptions(color){
 const out=[];
 for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(board[r][c]?.c===color){
  const first=rawCaptures(board,r,c);
  for(const m of first){
   const next=applyCaptureState(board,m),[rr,cc]=m.to;
   const capSet=new Set(m.cap.map(([a,b])=>a+','+b));
   const visited=new Set([rr+','+cc]);
   const total=1+bestCaptureDepth(next,rr,cc,capSet,m.dir,visited);
   out.push({...m,total});
  }
 }
 if(!out.length)return[];
 const max=Math.max(...out.map(m=>m.total));
 return out.filter(m=>m.total===max);
}
function allLegalMoves(color){
 const caps=captureOptions(color);if(caps.length)return caps;
 const out=[];for(let r=0;r<N;r++)for(let c=0;c<N;c++)if(board[r][c]?.c===color)out.push(...rawMoves(board,r,c));
 return out;
}
function legalFor(r,c){
 if(chain)return chain.from[0]===r&&chain.from[1]===c?chainMoves:[];
 return allLegalMoves(turn).filter(m=>m.from[0]===r&&m.from[1]===c);
}
function render(){
 const root=$('damaBoard');if(!root)return;root.innerHTML='';
 const legal=chain?chainMoves:allLegalMoves(turn);
 for(let r=0;r<N;r++)for(let c=0;c<N;c++){
  const cell=document.createElement('button');cell.type='button';cell.className='dama-cell '+((r+c)%2?'dama-dark':'dama-light');
  cell.setAttribute('aria-label',(r+1)+','+(c+1));
  const p=board[r][c];
  if(lastMove&&lastMove.to[0]===r&&lastMove.to[1]===c)cell.classList.add('dama-last-move');
  if(lastMove&&lastMove.cap.some(([a,b])=>a===r&&b===c))cell.classList.add('dama-capture-flash');
  if(selected&&selected[0]===r&&selected[1]===c)cell.classList.add('chosen');
  if(p){if(p.c===turn&&legal.some(m=>m.from[0]===r&&m.from[1]===c))cell.classList.add('dama-selectable');
   const piece=document.createElement('span');piece.className='dama-piece '+(p.c==='r'?'red-piece':'black-piece')+(p.k?' king-piece':'');
   piece.innerHTML=p.k?'<span class="dama-coin-crown">♛</span>':'';if(lastMove&&lastMove.to[0]===r&&lastMove.to[1]===c)piece.classList.add('dama-piece-land');cell.append(piece)}
  if(selected&&legal.some(m=>m.from[0]===selected[0]&&m.from[1]===selected[1]&&m.to[0]===r&&m.to[1]===c))cell.classList.add('dama-target');
  cell.onclick=()=>tap(r,c);root.append(cell);
 }
 $('damaTurn').textContent='نۆرەی '+sideName(turn);
 $('damaMoves').textContent=chain?'خواردنی زنجیرەیی · '+history.length+' جوڵە':history.length?history.length+' جوڵە':'هێشتا جوڵە نییە';
 if(lastMove){const marker=lastMove;requestAnimationFrame(()=>{if(lastMove===marker)lastMove=null})}
}
function tap(r,c){
 if(over||thinking||(mode==='ai'&&turn==='b'))return;
 const p=board[r][c];
 if(selected){
  const opts=legalFor(selected[0],selected[1]);
  const m=opts.find(x=>x.to[0]===r&&x.to[1]===c);
  if(m){play(m);return}
 }
 if(p?.c===turn&&(!chain||chain.from[0]===r&&chain.from[1]===c)){
  selected=[r,c];const opts=legalFor(r,c);render();
  status(chain?'دەبێت هەمان مۆرە بەردەوام بە خواردن بکات.':!opts.length?'ئەم مۆرەیە جوڵەی یاسایی نییە.':opts[0].cap.length?'خواردن ناچارییە؛ خانەی نیشانکراو هەڵبژێرە.':p.k?'ئاغا: بە هێڵی ڕاست بجووڵێ.':'بە پێشەوە، چەپ یان ڕاست بجووڵێ.');
 }else if(!chain){selected=null;render()}
}
function play(m){
 const [r,c]=m.from,[nr,nc]=m.to,p=board[r][c];
 lastMove={to:[nr,nc],cap:m.cap.map(([a,b])=>[a,b])};
 board[nr][nc]=p;board[r][c]=null;
 if(m.cap.length)for(const [cr,cc] of m.cap)board[cr][cc]=null;
 const wasKing=p.k;
 const label=(r+1)+','+(c+1)+' → '+(nr+1)+','+(nc+1)+(m.cap.length?' ×'+m.cap.length:'');
 history.push(label);
 if(m.cap.length){
  const capSet=new Set(chain?.captured||[]);for(const [cr,cc] of m.cap)capSet.add(cr+','+cc);
  const visited=new Set(chain?.visited||[]);visited.add(nr+','+nc);
  const nextCaps=rawCaptures(board,nr,nc,capSet,m.dir,visited);
  if(nextCaps.length){
   chain={from:[nr,nc],captured:[...capSet],visited:[...visited],lastDir:m.dir};
   const max=bestCaptureDepth(board,nr,nc,capSet,m.dir,visited);
   chainMoves=nextCaps.filter(x=>1+bestCaptureDepth(applyCaptureState(board,x),x.to[0],x.to[1],new Set([...capSet,...x.cap.map(([a,b])=>a+','+b)]),x.dir,new Set([...visited,x.to[0]+','+x.to[1]]))===max);
   selected=[nr,nc];render();status('خواردنی زنجیرەیی ناچارییە؛ هەمان مۆرە بەکاربهێنە.');if(mode==='ai'&&turn==='b')aiTimer=setTimeout(aiTurn,500);return;
  }
 }
 chain=null;chainMoves=[];selected=null;
 if(!wasKing&&((p.c==='r'&&nr===0)||(p.c==='b'&&nr===7)))p.k=true;
 turn=turn==='r'?'b':'r';
 const remaining=board.flat().filter(x=>x?.c===turn).length;
 const possible=allLegalMoves(turn);
 if(!remaining||!possible.length){over=true;render();status((turn==='b'?'🎉 سوور':'⚫ ڕەش')+' بردییەوە!');return}
 render();
 status(!wasKing&&p.k?'مۆرەکەت بووە ئاغا!':turn==='r'?'نۆرەی سوورە.':'نۆرەی ڕەشە.');
 if(mode==='ai'&&turn==='b')aiTimer=setTimeout(aiTurn,500);
}
function aiTurn(){
 aiTimer=null;if(over||turn!=='b')return;thinking=true;
 const ms=chain?chainMoves:allLegalMoves('b');if(!ms.length){thinking=false;over=true;status('سوور بردییەوە!');return}
 // Prefer captures, promotions, safe advances, and Aga mobility.
 let best=-Infinity,choices=[];
 for(const m of ms){
  const next=applyCaptureState(board,m),p=next[m.to[0]][m.to[1]];
  let score=(m.total||0)*100+(m.cap.length?1000:0)+(p.k?20:0);
  if(!p.k&&m.to[0]===7)score+=70;
  const threatened=rawCaptures(next,m.to[0],m.to[1]).length;
  score-=threatened*18;
  score+=Math.random()*12;
  if(score>best){best=score;choices=[m]}else if(score===best)choices.push(m);
 }
 thinking=false;play(choices[Math.floor(Math.random()*choices.length)]);
}
$('damaModeAI').onclick=()=>{mode='ai';$('damaModeAI').classList.add('active');$('damaModeLocal').classList.remove('active');initial()};
$('damaModeLocal').onclick=()=>{mode='local';$('damaModeLocal').classList.add('active');$('damaModeAI').classList.remove('active');initial()};
$('damaNew').onclick=initial;
$('damaBack').onclick=()=>{if(aiTimer)clearTimeout(aiTimer);screen.classList.add('hidden');if(document.body.classList.contains('royal-mobile-ready'))$('welcome')?.classList.remove('hidden');else $('gamehub').classList.remove('hidden');if(!document.body.classList.contains('royal-mobile-ready'))window.scrollTo({top:0,behavior:'smooth'})};
$('openDama').onclick=async()=>{if(window.ROYAL_REQUIRE_AUTH&&!await window.ROYAL_REQUIRE_AUTH())return;$('welcome')?.classList.add('hidden');$('gamehub').classList.add('hidden');screen.classList.remove('hidden');initial();if(!document.body.classList.contains('royal-mobile-ready'))window.scrollTo({top:0,behavior:'smooth'})};
initial();
})();