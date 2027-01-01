(()=>{'use strict';
const $=id=>document.getElementById(id);
const screen=$('damaScreen');if(!screen)return;
let board=[],turn='r',selected=null,mode='ai',over=false,history=[],thinking=false;
const inside=(r,c)=>r>=0&&r<8&&c>=0&&c<8;
const dirs=[[-1,0],[1,0],[0,-1],[0,1]];
const knight=[[1,2],[1,-2],[-1,2],[-1,-2],[2,1],[2,-1],[-2,1],[-2,-1]];
function initial(){
 board=Array.from({length:8},()=>Array(8).fill(null));
 // 16 pawns for each side: two complete rows.
 for(let r=0;r<2;r++)for(let c=0;c<8;c++)board[r][c]={c:'b',k:false};
 for(let r=6;r<8;r++)for(let c=0;c<8;c++)board[r][c]={c:'r',k:false};
 turn='r';selected=null;over=false;history=[];thinking=false;
 status('نۆرەی تۆیە؛ مۆرەیەکی سوور هەڵبژێرە.');render();
}
function status(s){$('damaStatus').textContent=s}
function movesFor(r,c){
 const p=board[r][c];if(!p)return[];
 const out=[];
 if(!p.k){
  const dr=p.c==='r'?-1:1,nr=r+dr;
  // Ordinary pieces may move one square forward, left, or right if empty.
  if(inside(nr,c)&&!board[nr][c])out.push({from:[r,c],to:[nr,c],cap:null});
  for(const dc of [-1,1])if(inside(r,c+dc)&&!board[r][c+dc])out.push({from:[r,c],to:[r,c+dc],cap:null});
  const cr=r+2*dr,mr=r+dr;
  if(inside(cr,c)&&board[mr][c]&&board[mr][c].c!==p.c&&!board[cr][c])
   out.push({from:[r,c],to:[cr,c],cap:[mr,c]});
 }else{
  // The Aga moves any number of empty squares horizontally or vertically.
  for(const [dr,dc] of dirs){
   let nr=r+dr,nc=c+dc;
   while(inside(nr,nc)&&!board[nr][nc]){out.push({from:[r,c],to:[nr,nc],cap:null});nr+=dr;nc+=dc}
   if(inside(nr,nc)&&board[nr][nc].c!==p.c)
    out.push({from:[r,c],to:[nr,nc],cap:[nr,nc]});
  }
  // Special L-shaped capture: the Aga may capture an enemy on a knight square.
  for(const [dr,dc] of knight){const nr=r+dr,nc=c+dc;if(inside(nr,nc)&&board[nr][nc]&&board[nr][nc].c!==p.c)out.push({from:[r,c],to:[nr,nc],cap:[nr,nc]})}
 }
 return out;
}
function allMoves(color){const out=[];for(let r=0;r<8;r++)for(let c=0;c<8;c++)if(board[r][c]?.c===color)out.push(...movesFor(r,c));return out}
function legalFrom(r,c){return allMoves(turn).filter(m=>m.from[0]===r&&m.from[1]===c)}
function render(){
 const root=$('damaBoard');root.innerHTML='';
 for(let r=0;r<8;r++)for(let c=0;c<8;c++){
  const b=document.createElement('button');b.type='button';b.className='dama-cell '+((r+c)%2?'dama-dark':'dama-light');b.setAttribute('aria-label',(r+1)+','+(c+1));
  const p=board[r][c];
  if(selected&&selected[0]===r&&selected[1]===c)b.classList.add('chosen');
  if(p){if(p.c===turn&&legalFrom(r,c).length)b.classList.add('dama-selectable');const s=document.createElement('span');s.className='dama-piece '+(p.c==='r'?'red-piece':'black-piece')+(p.k?' king-piece':'');s.textContent=p.k?'♛':'●';b.append(s)}
  if(selected&&legalFrom(selected[0],selected[1]).some(m=>m.to[0]===r&&m.to[1]===c))b.classList.add('dama-target');
  b.onclick=()=>tap(r,c);root.append(b);
 }
 $('damaTurn').textContent=turn==='r'?'🔴 سوور':'⚫ ڕەش';
 $('damaMoves').textContent=history.length?history.length+' جوڵە':'هێشتا جوڵە نییە';
}
function tap(r,c){
 if(over||thinking||(mode==='ai'&&turn==='b'))return;
 const p=board[r][c];
 if(selected){const m=legalFrom(selected[0],selected[1]).find(x=>x.to[0]===r&&x.to[1]===c);if(m){play(m);return}}
 if(p?.c===turn){selected=[r,c];const available=legalFrom(r,c);render();status(!available.length?'ئەم مۆرەیە لەبەر مۆرەکانی خۆی گیرساوەتەوە؛ مۆرەیەکی تر هەڵبژێرە.':p.k?'ئاغا: خانەی زێڕینی مەبەست هەڵبژێرە.':'خانە زێڕینییەکان شوێنی جوڵەی ئەم مۆرەن.')}
 else{selected=null;render()}
}
function play(m){
 const [r,c]=m.from,[nr,nc]=m.to,p=board[r][c];
 board[nr][nc]=p;board[r][c]=null;if(m.cap)board[m.cap[0]][m.cap[1]]=null;
 const crowned=!p.k&&((p.c==='r'&&nr===0)||(p.c==='b'&&nr===7));if(crowned)p.k=true;
 history.push((r+1)+','+(c+1)+' → '+(nr+1)+','+(nc+1));
 selected=null;turn=turn==='r'?'b':'r';
 const remaining=board.flat().filter(x=>x?.c===turn).length,possible=allMoves(turn);
 if(!remaining||!possible.length){over=true;status(turn==='b'?'🎉 تۆ بردتەوە!':'یاریزانی بەرامبەر بردییەوە.');render();return}
 render();status(crowned?'مۆرەکەت بووە ئاغا!':turn==='r'?'نۆرەی تۆیە.':'نۆرەی ڕەشە.');
 if(mode==='ai'&&turn==='b')setTimeout(aiTurn,450);
}
function aiTurn(){
 if(over||turn!=='b')return;thinking=true;
 const ms=allMoves('b');if(!ms.length){over=true;thinking=false;status('🎉 تۆ بردتەوە!');return}
 const captures=ms.filter(m=>m.cap),pool=captures.length?captures:ms;
 const m=pool[Math.floor(Math.random()*pool.length)];thinking=false;play(m);
}
$('damaModeAI').onclick=()=>{mode='ai';$('damaModeAI').classList.add('active');$('damaModeLocal').classList.remove('active');initial()};
$('damaModeLocal').onclick=()=>{mode='local';$('damaModeLocal').classList.add('active');$('damaModeAI').classList.remove('active');initial()};
$('damaNew').onclick=initial;
$('damaBack').onclick=()=>{screen.classList.add('hidden');$('gamehub').classList.remove('hidden');window.scrollTo({top:0,behavior:'smooth'})};
$('openDama').onclick=async()=>{if(window.ROYAL_REQUIRE_AUTH&&!await window.ROYAL_REQUIRE_AUTH())return;$('gamehub').classList.add('hidden');screen.classList.remove('hidden');initial();window.scrollTo({top:0,behavior:'smooth'})};
initial();
})();