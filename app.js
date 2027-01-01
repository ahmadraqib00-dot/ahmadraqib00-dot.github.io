import { Chess } from 'https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js';
import { initRoyalChess3D } from './chess3d.js';
window.Chess=Chess;
(()=>{'use strict';const $=x=>document.getElementById(x);let language='ku',mode='ai',mins=5,game,selected=null,flip=false,clock={w:300,b:300},ticker,last=null,active=false,sound=true,peer=null,conn=null,onlineColor=null,roomCode='',onlineRoomId=null,onlineVersion=-1,onlinePoll=null,onlineStarted=false,matchmakingPoll=null,matchmakingBusy=false;const dict={ku:{headline:'یارییەکان بە شێوازی پاشایان',intro:'هەموو یارییە دڵخوازەکانت لە یەک ئەپدا؛ بە ڕۆحی کوردی و دیزاینی پاشایان.',play:'♛　بینینی یارییەکان　➜',help:'ڕێنمایی یاری',choose:'جۆری یاری هەڵبژێرە',clock:'کاتی یاری',start:'دەستپێکردنی یاری ➜',back:'گەڕانەوە',exit:'دەرچوون',white:'سپی',black:'ڕەش',turn:'نۆرەی تۆیە',ready:'ئامادە',moves:'جوڵەکان',empty:'هێشتا هیچ جوڵەیەک نییە',undo:'گەڕاندنەوە',new:'یاری نوێ',radio:'♫ ڕادیۆی کوردی',radioText:'بەستەری ستریمێکی مۆڵەتپێدراو دابنێ و گوێ بگرە.',listen:'▶ پەخشکردن',guide:'چۆن یاری بکەیت',guideText:'مۆرەکە هەڵبژێرە و خانەی مەبەست دیاری بکە. لە دژی کۆمپیوتەر سپی یەکەم دەست پێدەکات.',thinking:'کۆمپیوتەر بیر دەکاتەوە...',check:'کیش!',mate:'کیشمات! یاری تەواو بوو.',draw:'یاری بە یەکسانی کۆتایی هات.',timeout:'کاتی یاری تەواو بوو.',radioerr:'بەستەری ستریم بنووسە.'},en:{headline:'Games, The Royal Way',intro:'Your favorite games in one app, with Kurdish spirit and a royal design.',play:'♛ Explore Games ➜',help:'How to Play',choose:'Choose your game',clock:'Game clock',start:'Start Game ➜',back:'Back',exit:'Exit',white:'White',black:'Black',turn:'Your turn',ready:'Ready',moves:'Moves',empty:'No moves yet',undo:'Undo',new:'New Game',radio:'♫ Kurdish Radio',radioText:'Paste a licensed radio stream URL to listen.',listen:'▶ Play',guide:'How to Play',guideText:'Select a piece, then its destination square. White moves first against the computer.',thinking:'Computer is thinking...',check:'Check!',mate:'Checkmate! Game over.',draw:'The game ended in a draw.',timeout:'Time is up.',radioerr:'Enter a stream URL.'},ar:{headline:'الألعاب بأسلوب الملوك',intro:'ألعابك المفضلة في تطبيق واحد بروح كردية وتصميم ملكي.',play:'♛ استكشف الألعاب ➜',help:'طريقة اللعب',choose:'اختر نوع اللعبة',clock:'وقت المباراة',start:'ابدأ المباراة ➜',back:'رجوع',exit:'خروج',white:'الأبيض',black:'الأسود',turn:'دورك',ready:'جاهز',moves:'النقلات',empty:'لا توجد نقلات بعد',undo:'تراجع',new:'لعبة جديدة',radio:'♫ راديو كردي',radioText:'أدخل رابط بث إذاعي مرخّص للاستماع.',listen:'▶ تشغيل',guide:'كيفية اللعب',guideText:'اختر قطعة ثم مربع الوجهة. يبدأ الأبيض أولاً ضد الكمبيوتر.',thinking:'الكمبيوتر يفكر...',check:'كش!',mate:'كش مات! انتهت اللعبة.',draw:'انتهت المباراة بالتعادل.',timeout:'انتهى الوقت.',radioerr:'أدخل رابط بث.'}};const t=k=>dict[language][k]||k;function languageSet(v){language=v;document.documentElement.lang=v;document.documentElement.dir=v==='en'?'ltr':'rtl';let map={headline:'headline',intro:'intro',play:'play',help:'help',choose:'choose',clock:'clocktitle',start:'start',back:'back',exit:'exit',white:'whitename',black:'blackname',moves:'moveshead',undo:'undo',new:'new',radio:'radiohead',radioText:'radionote',listen:'listen',guide:'guidetitle',guideText:'guidetext'};Object.entries(map).forEach(([k,id])=>$(id).textContent=t(k));$('guideback').textContent='← '+t('back');$('blackclock').textContent=fmt(clock.b);$('whiteclock').textContent=fmt(clock.w)}function screen(id){['welcome','setup','game','guide'].forEach(x=>$(x).classList.toggle('hidden',x!==id));$('gamehub').classList.toggle('hidden',id!=='games');document.querySelector('.ad-home').classList.toggle('hidden',id!=='welcome');if(!document.body.classList.contains('royal-mobile-ready'))window.scrollTo({top:0,behavior:'auto'})}function fmt(s){return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}function stopTimer(){clearInterval(ticker);ticker=null}function start(){if(mode==='online'){return}if(!window.Chess){alert('Chess engine loading failed. Check your internet connection.');return}stopTimer();game=new Chess();selected=null;flip=false;last=null;clock={w:mins*60,b:mins*60};active=true;$('status').textContent='';screen('game');draw();ticker=setInterval(()=>{if(!active||game.isGameOver())return;let c=game.turn();clock[c]=Math.max(0,clock[c]-1);$('whiteclock').textContent=fmt(clock.w);$('blackclock').textContent=fmt(clock.b);if(!clock[c]){active=false;stopTimer();$('status').textContent=t('timeout')}},1000)}function draw(){let board=game.board();if(!window.royalChess3D){window.royalChess3D=initRoyalChess3D($('board'),tap);window.royalChess3D.setQuality?.(document.body.dataset.graphics||'high');}let legal=selected?game.moves({square:selected,verbose:true}).map(m=>m.to):[];window.royalChess3D.update(board,selected,legal,last,flip);$('whiteclock').textContent=fmt(clock.w);$('blackclock').textContent=fmt(clock.b);$('moves').innerHTML='';let hist=game.history();if(!hist.length)$('moves').textContent=t('empty');hist.forEach((m,i)=>{let s=document.createElement('span');s.textContent=(i%2===0?(Math.floor(i/2)+1)+'. ':'')+m;$('moves').append(s)});$('status').textContent=game.isCheck()?t('check'):'';if(game.isGameOver()){active=false;stopTimer();$('status').textContent=game.isCheckmate()?t('mate'):t('draw')}}function tap(sq){if(!active||game.isGameOver()||(mode==='online'&&game.turn()!==onlineColor))return;let p=game.get(sq);if(selected){if(selected===sq){selected=null;draw();return}if(mode==='online'){submitOnlineMove(selected,sq);return}let m=null;try{m=game.move({from:selected,to:sq,promotion:'q'})}catch(e){}if(m){last={from:m.from,to:m.to};selected=null;draw();if(mode==='ai'&&!game.isGameOver()&&game.turn()==='b'){$('status').textContent=t('thinking');setTimeout(aiMove,90)}return}if(p&&p.color===game.turn()){selected=sq;draw();return}selected=null;draw();return}if(p&&p.color===game.turn()){selected=sq;draw()}}function aiMove(){if(!active||game.isGameOver()||game.turn()!=='b')return;let ms=game.moves({verbose:true});if(!ms.length)return;let vals={p:1,n:3,b:3,r:5,q:9,k:0};ms.sort((a,b)=>((b.captured?vals[b.captured]*1.8:0)+(b.san.includes('+')?2:0)+Math.random())-((a.captured?vals[a.captured]*1.8:0)+(a.san.includes('+')?2:0)+Math.random()));let m=ms[0];game.move({from:m.from,to:m.to,promotion:'q'});last={from:m.from,to:m.to};draw()}function beep(){if(!sound)return;try{let c=new(window.AudioContext||window.webkitAudioContext),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=520;g.gain.value=.035;o.start();o.stop(c.currentTime+.09)}catch(e){}}$('lang').onchange=e=>languageSet(e.target.value);$('play').onclick=()=>screen('games');$('gamesBack').onclick=()=>screen('welcome');async function requireRoyalAccount(){if(window.ROYAL_REQUIRE_AUTH)return await window.ROYAL_REQUIRE_AUTH();openAccountGate();return false}
function openAccountGate(){$('accountPanel')?.classList.remove('hidden');$('accountEmail')?.focus();if($('accountStatus'))$('accountStatus').textContent='بۆ کردنەوەی یاری، سەرەتا بچۆ ژوورەوە یان هەژمار دروست بکە.'}
function setGameLock(locked){const hub=$('gamehub');if(!hub)return;let gate=$('royalGameGate');if(!gate){gate=document.createElement('div');gate.id='royalGameGate';gate.className='royal-game-gate';gate.innerHTML='<div class="royal-gate-card"><div class="royal-gate-icon">♛</div><h3>چوونەژوورەوە پێویستە</h3><p>بۆ دەستپێکردنی یارییەکان، سەرەتا بچۆ ژوورەوە یان هەژمارێکی نوێ دروست بکە.</p><button type="button" class="gold" id="royalGateLogin">👤 چوونەژوورەوە / دروستکردنی هەژمار</button></div>';hub.append(gate);$('royalGateLogin').onclick=openAccountGate}gate.classList.toggle('hidden',!locked);hub.classList.toggle('account-locked',locked)}
window.addEventListener('royal-auth-changed',e=>setGameLock(!e.detail?.signedIn));
setTimeout(async()=>{if(window.ROYAL_HAS_SESSION){const ok=await window.ROYAL_HAS_SESSION();setGameLock(!ok)}else setGameLock(true)},700);async function showChessSetup(){if(!await requireRoyalAccount())return;resetOnline();mode='ai';document.querySelectorAll('.mode').forEach((b)=>b.classList.toggle('active',b.dataset.mode==='ai'));$('onlinePanel').classList.add('hidden');$('matchmakingPanel').classList.add('hidden');$('friendsPanel').classList.add('hidden');$('start').classList.remove('hidden');screen('setup')}$('openChess')&&($('openChess').onclick=showChessSetup);
document.querySelectorAll('[data-quick]').forEach(b=>b.onclick=async()=>{if(!await requireRoyalAccount())return;
 const choice=b.dataset.quick;
 if(choice==='friends'){await showChessSetup();mode='friends';document.querySelectorAll('.mode').forEach(x=>x.classList.toggle('active',x.dataset.mode==='friends'));$('friendsPanel').classList.remove('hidden');$('start').classList.add('hidden');if(window.ROYAL_FRIENDS_REFRESH)window.ROYAL_FRIENDS_REFRESH();return}
 await showChessSetup();mode=choice==='public'?'matchmaking':choice;
 document.querySelectorAll('.mode').forEach(x=>x.classList.toggle('active',x.dataset.mode===mode));
 $('matchmakingPanel').classList.toggle('hidden',mode!=='matchmaking');
 $('onlinePanel').classList.add('hidden');$('friendsPanel').classList.add('hidden');
 $('start').classList.toggle('hidden',mode==='matchmaking');
 $('clocktitle').scrollIntoView?.({block:'nearest',behavior:'auto'});
 if(mode==='matchmaking'){$('findRandomMatch').classList.remove('hidden');$('cancelRandomMatch').classList.add('hidden');matchmakingStatus('کاتی یاری هەڵبژێرە، پاشان گەڕان دەست پێبکە.')}
});$('help').onclick=()=>screen('guide');$('back').onclick=()=>{resetOnline();mode='ai';screen('welcome')};$('guideback').onclick=()=>screen('welcome');$('home').onclick=e=>{e.preventDefault();screen('welcome')};document.querySelectorAll('.mode').forEach(b=>b.onclick=async()=>{if(!await requireRoyalAccount())return;document.querySelectorAll('.mode').forEach(x=>x.classList.remove('active'));b.classList.add('active');mode=b.dataset.mode;$('onlinePanel').classList.toggle('hidden',mode!=='online');$('matchmakingPanel').classList.toggle('hidden',mode!=='matchmaking');$('friendsPanel').classList.toggle('hidden',mode!=='friends');$('start').classList.toggle('hidden',mode==='online'||mode==='matchmaking'||mode==='friends');if(mode==='friends'&&window.ROYAL_FRIENDS_REFRESH)window.ROYAL_FRIENDS_REFRESH()});document.querySelectorAll('[data-time]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-time]').forEach(x=>x.classList.remove('active'));b.classList.add('active');mins=+b.dataset.time});$('start').onclick=async()=>{if(await requireRoyalAccount())start()};$('new').onclick=()=>{if(mode==='online'){onlineStatus('بۆ یارییەکی نوێ ژوورێکی نوێ دروست بکە.');return}start()};$('exit').onclick=()=>{stopTimer();if(onlinePoll)clearInterval(onlinePoll);onlinePoll=null;active=false;resetOnline();screen('welcome')};$('flip').onclick=()=>{flip=!flip;draw()};$('undo').onclick=()=>{if(!game)return;game.undo();if(mode==='ai'&&game.turn()==='b')game.undo();last=null;active=true;draw()};$('listen').onclick=()=>{let u=$('stream').value.trim();if(!u){$('status').textContent=t('radioerr');return}$('audio').src=u;$('audio').play().catch(()=>$('status').textContent='Stream unavailable')};$('stop').onclick=()=>{$('audio').pause();$('audio').removeAttribute('src')};function onlineStatus(s){const el=$('onlineStatus');if(el)el.textContent=s}
function resetOnline(){if(matchmakingPoll){clearInterval(matchmakingPoll);onlineRequest({action:'cancel_matchmaking'}).catch(()=>{});}if(onlinePoll)clearInterval(onlinePoll);matchmakingPoll=null;matchmakingBusy=false;onlinePoll=null;$('findRandomMatch')?.classList.remove('hidden');$('cancelRandomMatch')?.classList.add('hidden');onlineRoomId=null;onlineVersion=-1;onlineStarted=false;onlineColor=null;roomCode=''}
async function onlineRequest(payload){if(!window.ROYAL_ONLINE_REQUEST)throw new Error('خزمەتگوزاری سێرڤەر هێشتا دامەزرێنراوە نییە.');return await window.ROYAL_ONLINE_REQUEST(payload)}
function beginOnline(color){if(!window.Chess)return;stopTimer();game=new Chess();selected=null;flip=false;last=null;clock={w:mins*60,b:mins*60};active=true;onlineColor=color;onlineStarted=true;screen('game');draw();onlineStatus('پەیوەندی بە سێرڤەری یاری سەرکەوتوو بوو.')}
function syncOnlineState(room){
 if(room.status==='waiting'){onlineStatus('ژوور دروست بوو؛ کۆدەکە بۆ هاوڕێکەت بنێرە. چاوەڕێی یاریزانێکی تر بە.');return}
 if(room.status==='active'&&!onlineStarted)beginOnline(onlineColor);
 if(!game)return;
 if(room.version!==onlineVersion){const next=new Chess();try{if(room.pgn)next.loadPgn(room.pgn);else next.load(room.fen)}catch(e){next.load(room.fen)}game=next;onlineVersion=room.version;selected=null;draw()}
 if(room.status==='finished'){active=false;stopTimer();$('status').textContent=room.result==='draw'?'یاری بە یەکسانی کۆتایی هات.':'یاری تەواو بوو؛ ئەنجامەکە پشتڕاست کراوەتەوە.';onlineStatus('یاری تەواو بوو؛ ئەنجامەکە لە سێرڤەر تۆمار کرا.');if(window.ROYAL_REFRESH)window.ROYAL_REFRESH()}
}
async function pollOnlineRoom(){if(!onlineRoomId)return;try{const d=await onlineRequest({action:'state',room_id:onlineRoomId});syncOnlineState(d.room)}catch(e){onlineStatus(e.message||'پەیوەندی بە سێرڤەر پچڕا.')}}
function startOnlinePolling(){if(onlinePoll)clearInterval(onlinePoll);pollOnlineRoom();onlinePoll=setInterval(pollOnlineRoom,1200)}
async function submitOnlineMove(from,to){if(!active||!onlineRoomId||game.turn()!==onlineColor)return;try{await onlineRequest({action:'move',room_id:onlineRoomId,from,to,promotion:'q'});selected=null;await pollOnlineRoom()}catch(e){selected=null;onlineStatus(e.message||'جوڵەکە لە سێرڤەر قبوڵ نەکرا.');await pollOnlineRoom();draw()}}

function matchmakingStatus(s){const el=$('matchmakingStatus');if(el)el.textContent=s}
async function checkRandomMatch(){
 if(matchmakingBusy)return;
 matchmakingBusy=true;
 try{
  const result=await onlineRequest({action:'matchmake'});
  if(result.status==='matched'&&result.room_id){
   const state=await onlineRequest({action:'state',room_id:result.room_id});
   const room=state?.room;
   if(room?.status!=='active'||!room?.white_player||!room?.black_player||room.white_player===room.black_player||!['w','b'].includes(state.color)){
    await onlineRequest({action:'match_ack',room_id:result.room_id}).catch(()=>{});
    matchmakingStatus('هاوبەشی چالاک نەدۆزرایەوە؛ بەردەوامین لە گەڕان بەدوای یاریزانێکی ڕاستەقینە...');
    return;
   }
   if(matchmakingPoll)clearInterval(matchmakingPoll);matchmakingPoll=null;
   await onlineRequest({action:'match_ack',room_id:result.room_id}).catch(()=>{});
   onlineRoomId=result.room_id;onlineColor=state.color;mode='online';
   matchmakingStatus('دوو یاریزان لە سێرڤەر پشتڕاست کرانەوە؛ یاری دەست پێدەکات.');
   beginOnline(state.color);startOnlinePolling();return;
  }
  matchmakingStatus('لە ڕیزی چاوەڕوانیدایت؛ بەدوای یاریزانێکی تر دەگەڕێین...');
 }catch(e){matchmakingStatus(e.message||'گەڕان بەدوای یاریزان سەرکەوتوو نەبوو.')}
 finally{matchmakingBusy=false}
}
$('findRandomMatch').onclick=async()=>{
 try{
  resetOnline();matchmakingStatus('گەڕان بەدوای یاریزان دەست پێدەکات...');
  $('findRandomMatch').classList.add('hidden');$('cancelRandomMatch').classList.remove('hidden');
  await checkRandomMatch();
  if(!onlineRoomId&&!matchmakingPoll)matchmakingPoll=setInterval(checkRandomMatch,2200);
 }catch(e){matchmakingStatus(e.message||'هەڵەیەک ڕوویدا.')}
};
$('cancelRandomMatch').onclick=async()=>{
 if(matchmakingPoll)clearInterval(matchmakingPoll);matchmakingPoll=null;matchmakingBusy=false;
 try{await onlineRequest({action:'cancel_matchmaking'});matchmakingStatus('چاوەڕوانی هەڵوەشایەوە.')}
 catch(e){matchmakingStatus(e.message||'هەڵوەشاندنەوە سەرکەوتوو نەبوو.')}
 $('findRandomMatch').classList.remove('hidden');$('cancelRandomMatch').classList.add('hidden');
};

$('createRoom').onclick=async()=>{try{resetOnline();onlineStatus('ژوور لە سێرڤەر دروست دەکرێت...');const d=await onlineRequest({action:'create'});onlineRoomId=d.room.id;onlineColor='w';roomCode=d.room.code;$('roomCode').textContent=roomCode;$('joinCode').value=roomCode;onlineStatus('ژوور دروست بوو. کۆدەکە بۆ هاوڕێکەت بنێرە.');startOnlinePolling()}catch(e){onlineStatus(e.message||'دروستکردنی ژوور سەرکەوتوو نەبوو.')}}
$('joinRoom').onclick=async()=>{const code=$('joinCode').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,'');if(code.length!==6){onlineStatus('کۆدی ٦ پیت/ژمارەی ژوور بنووسە.');return}try{resetOnline();onlineStatus('بە سێرڤەرەوە پەیوەست دەبیت...');const d=await onlineRequest({action:'join',code});onlineRoomId=d.room.id;onlineColor='b';beginOnline('b');startOnlinePolling()}catch(e){onlineStatus(e.message||'چوونە ژوورەوە سەرکەوتوو نەبوو.')}}
window.addEventListener('royal-start-friend-game',e=>{
 const room=e.detail;if(!room?.room?.id)return;
 resetOnline();onlineRoomId=room.room.id;onlineColor=room.color;mode='online';
 beginOnline(room.color);startOnlinePolling();
});
$('shopOpen').onclick=()=>{stopTimer();$('gamehub').classList.add('hidden');$('royalShop').classList.remove('hidden');document.querySelector('.ad-home').classList.add('hidden');window.scrollTo({top:0,behavior:'smooth'})};$('accountOpen').onclick=()=>{$('accountPanel')?.classList.remove('hidden');$('accountEmail')?.focus()};$('shopBack').onclick=()=>{ $('royalShop').classList.add('hidden'); screen('welcome'); };
let selectedPack=null;
document.querySelectorAll('[data-pack]').forEach(btn=>btn.addEventListener('click',()=>{
 selectedPack={id:btn.dataset.pack,coins:btn.dataset.coins,price:btn.dataset.price};
 $('requestSummary').textContent='پاکێجی '+selectedPack.coins+' کۆین · '+Number(selectedPack.price).toLocaleString('en-US')+' دیناری عێراقی (نرخی کاتی)';
 $('coinRequest').classList.remove('hidden');
 $('requestStatus').textContent='';
 $('coinRequest').scrollIntoView({behavior:'smooth',block:'center'});
}));
$('settingsOpen').onclick=()=>{$('settingsPanel').classList.remove('hidden')};
$('settingsClose').onclick=()=>{$('settingsPanel').classList.add('hidden')};
$('settingsDone').onclick=()=>{$('settingsPanel').classList.add('hidden')};
$('settingsPanel').addEventListener('click',e=>{if(e.target===$('settingsPanel'))$('settingsPanel').classList.add('hidden')});
$('soundToggle').onchange=e=>{sound=e.target.checked};
$('graphicsQuality').onchange=e=>{document.body.dataset.graphics=e.target.value};
$('lang').onchange=e=>languageSet(e.target.value);
languageSet('ku');if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(()=>{}));})();