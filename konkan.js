(()=>{'use strict';
const $=id=>document.getElementById(id);
const colors=['red','blue','black','yellow'], symbols={red:'●',blue:'◆',black:'♠',yellow:'✦'};
let players=[],deck=[],discard=[],cap=null,joker=null,opened=false,selected=new Set(),turn=0,finished=false,log='',timer=null,round=1;
const tile=(c,n,id,antique=false)=>({c,n,id,antique});
const val=t=>t.antique?0:(t.n===1||t.n>=10?10:t.n);
const fmt=t=>t.antique?'A':String(t.n);
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function makeDeck(){let d=[],id=1;for(const c of colors)for(let n=1;n<=13;n++)for(let k=0;k<2;k++)d.push(tile(c,n,id++));d.push(tile('antique','A',id++,true),tile('antique','A',id++,true));return shuffle(d)}
function makeDeal(){
 let all=makeDeck();players=[{name:'تۆ',team:0,hand:[]},{name:'یاریکەری ٢',team:1,hand:[]},{name:'هاوتیمی تۆ',team:0,hand:[]},{name:'یاریکەری ٤',team:1,hand:[]}];
 // captain is seat 0; 15 for captain, 14 for each other seat
 players[0].hand=all.splice(0,15);
 for(let p=1;p<4;p++)players[p].hand=all.splice(0,14);
 cap=all.shift();
 const jn=cap.n===1?13:cap.n-1;joker={c:cap.c,n:jn};
 // Keep the full 48-tile draw pile after dealing; the two antique tiles are included in the 106-tile set.
 deck=shuffle(all);
 discard=[];turn=0;opened=false;finished=false;selected.clear();
}
function chosen(){return players[0].hand.filter(t=>selected.has(t.id))}
function meldValue(ts){
 if(ts.length<3||ts.length>5||ts.some(t=>t.antique))return -1;
 const nums=ts.map(t=>t.n),cols=ts.map(t=>t.c);
 const group=nums.every(n=>n===nums[0])&&new Set(cols).size===ts.length;
 let run=false;
 if(cols.every(c=>c===cols[0])){const ns=nums.slice().sort((a,b)=>a-b);run=ns.every((n,i)=>!i||n===ns[i-1]+1)||ns.join(',')==='1,12,13'}
 return group||run?ts.reduce((s,t)=>s+val(t),0):-1;
}
function findMelds(ts){if(!ts.length)return [];const first=ts[0];for(let n=3;n<=Math.min(5,ts.length);n++){const rest=ts.slice(1);function pick(i,left,acc){if(!left){const m=[first,...acc];if(meldValue(m)>=0){const tail=findMelds(ts.filter(t=>!m.includes(t)));if(tail)return [m,...tail]}return null}for(let k=i;k<=rest.length-left;k++){const r=pick(k+1,left-1,[...acc,rest[k]]);if(r)return r}return null}const got=pick(0,n-1,[]);if(got)return got}return null}
function el(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n}
function playTileSound(){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=new C(),o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.setValueAtTime(520,c.currentTime);o.frequency.exponentialRampToValueAtTime(250,c.currentTime+.075);g.gain.setValueAtTime(.0001,c.currentTime);g.gain.exponentialRampToValueAtTime(.12,c.currentTime+.008);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.11);o.connect(g);g.connect(c.destination);o.start();o.stop(c.currentTime+.12);o.onended=()=>c.close()}catch(e){}}
function backNode(){const b=el('button','ktile kback-tile','');b.type='button';b.setAttribute('aria-label','کێشانی تاشەبەرد');b.innerHTML='<span>♛</span><small>ROYAL</small>';b.onclick=()=>draw(false);return b}
function tileNode(t,interactive=false){const b=el('button','ktile '+(t.antique?'antique':t.c));b.append(el('small','',symbols[t.c]||'✧'),el('strong','',fmt(t)),el('small','',t.antique?'ئەنتیک':t.c));if(interactive){if(selected.has(t.id))b.classList.add('sel');b.onclick=()=>{selected.has(t.id)?selected.delete(t.id):selected.add(t.id);render()}}else b.disabled=true;return b}
function render(){
 const root=$('konkanScreen');if(!root)return;
 root.querySelector('#khand').replaceChildren(...players[0].hand.map(t=>tileNode(t,true)));
 root.querySelector('#kcount').textContent=players[0].hand.length+' پارچە';
 root.querySelector('#kdeck').textContent=deck.length;
 const pile=root.querySelector('#kdrawPile');if(pile){pile.replaceChildren();const count=Math.min(deck.length,14);for(let i=0;i<count;i++){const b=backNode();b.style.setProperty('--pile-i',i);pile.append(b)}if(!deck.length)pile.append(el('span','pile-empty','بەتاڵە'))}
 root.querySelector('#kdiscard').textContent=discard.length?fmt(discard[discard.length-1])+' '+symbols[discard[discard.length-1].c]:'—';
 root.querySelector('#kcap').textContent=fmt(cap)+' '+symbols[cap.c];
 root.querySelector('#kjokerInfo').textContent='جوکەر: '+fmt(joker)+' '+symbols[joker.c]+' (هەمان ڕەنگی کاپ)';
 root.querySelector('#kopen').textContent=opened?'دەستت کراوەتەوە':'کردنەوە: ٨١ خاڵ';
 root.querySelector('#klog').textContent=log;
 const seatBox=(p,i)=>{const box=el('div','seat seat-'+i);box.append(el('b','',p.name),el('span','',p.hand.length+' پارچە'));if(i!==0){const backs=el('div','opponent-rack');for(let n=0;n<Math.min(p.hand.length,9);n++)backs.append(el('i','opponent-tile'));box.append(backs)}else box.classList.add('you');return box};root.querySelector('#seatTop').replaceChildren(seatBox(players[2],2));root.querySelector('#seatLeft').replaceChildren(seatBox(players[1],1));root.querySelector('#seatRight').replaceChildren(seatBox(players[3],3));root.querySelector('#kplayers').replaceChildren(seatBox(players[0],0));
}
function say(s){log=s;render()}
function deal(){makeDeal();say('دابەشکردن تەواو بوو. ١٥ پارچە بۆ تۆ و ١٤ پارچە بۆ هەر یاریزانێکی تر. کاپ و جوکەر دیاریکران.');}
function draw(fromDiscard=false){if(finished||turn!==0)return;if(fromDiscard){if(!discard.length){say('هێشتا هیچ پارچەیەک لە فڕێدان نییە.');return}players[0].hand.push(discard.pop());playTileSound()}else{if(!deck.length){say('کۆمەڵەی کێشان بەتاڵە.');return}players[0].hand.push(deck.pop());playTileSound()}selected.clear();say('پارچەکەت وەرگرت. ئێستا دەتوانیت دەست بکەیتەوە یان یەک پارچە فڕێ بدەیت.')}
function meld(){const ts=chosen(),parts=findMelds(ts);if(!parts){say('هەڵبژاردەکەت گرووپ یان ڕیزی دروست نییە.');return}const points=parts.flat().reduce((s,t)=>s+val(t),0);if(!opened&&points<81){say('بۆ کردنەوە کۆی بەها دەبێت لانیکەم ٨١ بێت؛ ئێستا '+points+' خاڵە.');return}opened=true;players[0].hand=players[0].hand.filter(t=>!selected.has(t.id));selected.clear();say('کۆمەڵەکانت دانران ('+points+' خاڵ).');}
function discardOne(){const ts=chosen();if(ts.length!==1){say('تەنها یەک پارچە هەڵبژێرە بۆ فڕێدان.');return}const t=ts[0];players[0].hand=players[0].hand.filter(x=>x.id!==t.id);discard.push(t);selected.clear();if(!players[0].hand.length){finished=true;say('دەستت تەواو کرد. ئەمە تاقیکردنەوەی بنەڕەتییە؛ هەژمارکردنی خاڵی تیمەکان دواتر زیاد دەکرێت.');return}turn=1;say('پارچەکەت فڕێدرا. نۆرەی یاریزانانی ترە...');timer=setTimeout(botTurns,850)}
function botTurns(){if(finished)return;for(let i=1;i<4;i++){if(deck.length)players[i].hand.push(deck.pop());if(players[i].hand.length){const idx=Math.floor(Math.random()*players[i].hand.length);discard.push(players[i].hand.splice(idx,1)[0])}}turn=0;say('نۆرەکەتەوە. لە کۆمەڵەی کێشان یان دوا فڕێدراو پارچەیەک وەرگرە.')}
function show(variant='erbil'){
 document.querySelectorAll('#welcome,#gamehub,.ad-home,#setup,#game,#guide').forEach(x=>x.classList.add('hidden'));
 let root=$('konkanScreen');if(!root){root=document.createElement('section');root.id='konkanScreen';root.className='screen';document.querySelector('main').append(root)}
 root.classList.remove('hidden');
 root.innerHTML='<div class="konkan-top"><button id="kback">← گەڕانەوە</button><b>♛ ROYAL KONKAN · ERBIL CLASSIC</b><button id="knew">دابەشکردنەوە</button></div><div class="konkan-board"><div class="seat-row top" id="seatTop"></div><div class="seat-row side left" id="seatLeft"></div><div class="seat-row side right" id="seatRight"></div><div class="konkan-center"><div class="konkan-meta"><span>کاپ: <b id="kcap">—</b></span><span id="kjokerInfo">جوکەر</span><span id="kopen">کردنەوە: ٨١ خاڵ</span></div><div class="center-zones"><div class="draw-pile-zone"><small>تاشەبەردەکانی کێشان · دەست لەسەر یەکێکیان دابنێ</small><b id="kdeck">—</b><div id="kdrawPile" class="draw-pile"></div></div><div><small>کۆمەڵەی فڕێدان</small><b id="kdiscard">—</b><button id="ktake">وەرگرتنی دوا فڕێدراو</button></div></div><div class="meld-zone"><small>شوێنی دانانی گرووپ و ڕیز</small><div>هێشتا کۆمەڵەیەک دانەنراوە</div></div></div><div class="seat-row bottom" id="kplayers"></div></div><div class="konkan-rack"><div class="rack-title"><b>تەختەی تاشەبەردەکانی تۆ</b><span id="kcount">—</span></div><div class="konkan-hand" id="khand"></div><div class="konkan-controls"><button id="kmeld">✓ دانانی کۆمەڵە</button><button id="kdiscardBtn">↗ فڕێدان</button></div></div><div class="konkan-log" id="klog"></div><div class="konkan-rules"><h3>یاسای هەولێر · بنەمای تاقیکردنەوە</h3><p>٤ یاریزان · ٢ تیمی ٢ کەسی · ١٠٦ تاشەبەرد · کاپتن ١٥ و هەر یاریزانێکی تر ١٤ · کردنەوە بە ٨١ خاڵ.</p><p>تێبینی: ئەم قۆناغە مێز و دابەشکردنی دروست و ڕاکی تۆ جێبەجێ دەکات. یاساکانی تەواوی جوکەر، دزین، کۆنکان، قفڵ، دوورخستنەوە و سزاکانی خولەکان هێشتا دەبێت بە وردی زیاد بکرێن.</p></div>';
 $('kback').onclick=()=>{clearTimeout(timer);root.classList.add('hidden');document.querySelectorAll('#welcome,#gamehub,.ad-home').forEach(x=>x.classList.remove('hidden'));window.scrollTo(0,0)};
 $('knew').onclick=deal;$('ktake').onclick=()=>draw(true);$('kmeld').onclick=meld;$('kdiscardBtn').onclick=discardOne;
 if(variant==='erbil'){deal()}else{root.querySelector('#klog').textContent='یاسای سلێمانی هێشتا ئامادە نییە.'}
}
window.startRoyalKonkan=show;
})();