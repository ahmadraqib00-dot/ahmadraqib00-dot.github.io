import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const SUPABASE_URL='https://yljtcuinqwtdmjvywvkx.supabase.co';
const SUPABASE_KEY='sb_publishable_Gw1Tp2xut_FtJNmaLIB-Ew_uxCryKMD';
const supabase=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
window.ROYAL_HAS_SESSION=async()=>{const {data:{session}}=await supabase.auth.getSession();return !!session?.user};
window.ROYAL_REQUIRE_AUTH=async()=>{const {data:{session}}=await supabase.auth.getSession();if(session?.user)return true;const shop=document.getElementById('shopOpen');if(shop)shop.click();setTimeout(()=>{document.getElementById('royalAuth')?.scrollIntoView({behavior:'smooth',block:'start'});document.getElementById('authStatus').textContent='بۆ یاریکردن، سەرەتا بە Google یان ئیمەیڵ یان ژمارەی مۆبایل بچۆ ژوورەوە.';},120);return false};
const $=id=>document.getElementById(id);
async function royalGoogleSignIn(show){
 const redirectTo='https://ahmadraqib00-dot.github.io/';
 show('پەیوەندی بە Google دەکرێت...');
 try{
  const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo,queryParams:{prompt:'select_account'}}});
  if(error)show('چوونەژوورەوە بە Google سەرکەوتوو نەبوو: '+error.message+'؛ ڕێکخستنی Google Provider و Redirect URL لە Supabase بپشکنە.');
 }catch(e){show('هەڵەی پەیوەندی بە Google: '+(e?.message||'دووبارە هەوڵ بدە.'))}
}

const accountStatus=(s)=>{const el=$('accountStatus');if(el)el.textContent=s;status(s)};
$('accountOpen')?.addEventListener('click',()=>{$('accountPanel')?.classList.remove('hidden');$('accountEmail')?.focus()});
$('accountClose')?.addEventListener('click',()=>{$('accountPanel')?.classList.add('hidden')});
$('forgotPassword')?.addEventListener('click',async()=>{const email=$('accountEmail')?.value.trim();if(!email){accountStatus('سەرەتا ئیمەیڵەکەت بنووسە، پاشان دوگمەی بیرچوونەوە دابگرە.');$('accountEmail')?.focus();return}accountStatus('لینکی گۆڕینی وشەی نهێنی دەنێردرێت...');const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});accountStatus(error?'ناردنی لینک سەرکەوتوو نەبوو: '+error.message:'ئەگەر ئەم ئیمەیڵە هەژماری هەبێت، لینکی گۆڕینی وشەی نهێنی بۆی نێردرا. inbox و spam بپشکنە.');});
$('saveNewPassword')?.addEventListener('click',async()=>{const password=$('newAccountPassword')?.value||'';if(password.length<6){accountStatus('وشەی نهێنیی نوێ دەبێت لانیکەم ٦ پیت بێت.');return}accountStatus('وشەی نهێنی نوێ پاشەکەوت دەکرێت...');const {error}=await supabase.auth.updateUser({password});if(error){accountStatus('گۆڕینی وشەی نهێنی سەرکەوتوو نەبوو: '+error.message);return}$('newAccountPassword').value='';$('recoveryBox')?.classList.add('hidden');accountStatus('وشەی نهێنیی نوێت بە سەرکەوتوویی پاشەکەوت کرا. ئێستا دەتوانیت بەو وشەیە بچیتە ژوورەوە.');});
async function saveAccountPhoto(user){
 const file=$('accountPhoto')?.files?.[0];
 const displayName=$('accountDisplayName')?.value.trim();
 const metadata={...(user.user_metadata||{})};
 if(displayName)metadata.display_name=displayName;
 if(file){
  if(file.size>5*1024*1024)throw new Error('وێنەکە دەبێت لە ٥ مێگابایت کەمتر بێت.');
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('تەنها JPG، PNG یان WEBP قبوڵە.');
  const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';
  const path=user.id+'/avatar.'+ext;
  const {error:uploadError}=await supabase.storage.from('royal-avatars').upload(path,file,{upsert:true,contentType:file.type,cacheControl:'3600'});
  if(uploadError)throw new Error('وێنەکە پاشەکەوت نەکرا: '+uploadError.message+'؛ پێویستە bucket ـی royal-avatars و مۆڵەتەکانی چالاک بن.');
  const {data}=supabase.storage.from('royal-avatars').getPublicUrl(path);
  metadata.avatar_url=data.publicUrl+'?v='+Date.now();
 }
 if(displayName||file){
  const {data,error}=await supabase.auth.updateUser({data:metadata});
  if(error)throw error;
  if(data.user?.user_metadata?.avatar_url)$('accountAvatarPreview').src=data.user.user_metadata.avatar_url;
 }
}
$('accountPhoto')?.addEventListener('change',e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(f.type)){accountStatus('وێنەی JPG/PNG/WEBP و کەمتر لە ٥ مێگابایت هەڵبژێرە.');e.target.value='';return}$('accountAvatarPreview').src=URL.createObjectURL(f)});
$('accountCreate')?.addEventListener('click',async()=>{
 const email=$('accountEmail').value.trim(),password=$('accountPassword').value;
 if(!email||!password){accountStatus('ئیمەیڵ و وشەی نهێنی پڕ بکەرەوە.');return}
 if(password.length<6){accountStatus('وشەی نهێنی دەبێت لانیکەم ٦ پیت بێت.');return}
 const {data:{session:current}}=await supabase.auth.getSession();
 if(current?.user){accountStatus('ئەم ئامێرە پێشتر بە هەژمارێک چووەتە ژوورەوە؛ بۆ هەژماری هەمان ئیمەیڵ دوگمەی چوونەژوورەوە بەکاربهێنە.');return}
 accountStatus('هەژمارەکەت دروست دەکرێت...');
 const displayName=$('accountDisplayName').value.trim();
 const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname,data:displayName?{display_name:displayName}:{}}});
 if(error){accountStatus('هەڵە: '+error.message);return}
 if(data.user&&!data.session&&Array.isArray(data.user.identities)&&data.user.identities.length===0){accountStatus('ئەم ئیمەیڵە پێشتر هەژماری هەیە. هەژمارێکی تر دروست مەکە؛ هەمان ئیمەیڵ و وشەی نهێنی بنووسە و دوگمەی «چوونەژوورەوە» دابگرە.');return}
 if(data.session&&data.user){
  try{await saveAccountPhoto(data.user)}catch(e){accountStatus(e.message);return}
  accountStatus('هەژمارەکەت دروست بوو؛ وێنە و زانیارییەکان پاشەکەوت کران.');
  $('accountPanel').classList.add('hidden');
  window.dispatchEvent(new CustomEvent('royal-auth-changed',{detail:{signedIn:true}}));
  refresh();
 }else{
  accountStatus('هەژمارەکەت دروست بوو، بەڵام Supabase داوای پشتڕاستکردنەوەی ئیمەیڵ دەکات. inbox و spam بپشکنە، بە هەمان ئیمەیڵ پشتڕاستی بکەرەوە، پاشان لێرە بە هەمان ئیمەیڵ و وشەی نهێنی بچۆ ژوورەوە. هەژمارێکی نوێ دروست مەکە.');
 }
});
$('accountLogin')?.addEventListener('click',async()=>{
 const email=$('accountEmail').value.trim(),password=$('accountPassword').value;
 if(!email||!password){accountStatus('هەمان ئیمەیڵ و وشەی نهێنیی هەژمارەکەت بنووسە.');return}
 accountStatus('چوونەژوورەوە...');
 const {data,error}=await supabase.auth.signInWithPassword({email,password});
 if(error){accountStatus('چوونەژوورەوە سەرکەوتوو نەبوو: '+error.message+'؛ ئەگەر هەژمارەکەت نوێیە، سەرەتا ئیمەیڵەکەت پشتڕاست بکەرەوە.');return}
 try{await saveAccountPhoto(data.user)}catch(e){accountStatus(e.message);return}
 accountStatus('بە سەرکەوتوویی چوویتە ژوورەوە. هەژمارەکەت پاشەکەوت کرا.');
 $('accountPanel').classList.add('hidden');
 window.dispatchEvent(new CustomEvent('royal-auth-changed',{detail:{signedIn:true}}));
 refresh();
});
$('accountGoogle')?.addEventListener('click',()=>royalGoogleSignIn(accountStatus));
$('accountApple')?.addEventListener('click',async()=>{accountStatus('دەچیتە Apple...');const {error}=await supabase.auth.signInWithOAuth({provider:'apple',options:{redirectTo:location.origin+location.pathname}});if(error)accountStatus(error.message)});

const status=(s)=>{const el=$('authStatus');if(el)el.textContent=s};
const balance=(n)=>{const value=Number.isFinite(Number(n))?Number(n).toLocaleString('en-US')+' 🪙':'—';const el=document.querySelector('.coin-wallet strong');if(el)el.textContent=value;const head=document.getElementById('headerCoinBalance');if(head)head.textContent=value};
async function loadRoyalIq(user){
 const statusEl=$('royalIqStatus');
 const set=(id,value)=>{const el=$(id);if(el)el.textContent=String(value)};
 try{
  if(user){
   const {data,error}=await supabase.from('royal_chess_ratings').select('rating,games_played,wins,draws,losses').eq('user_id',user.id).maybeSingle();
   if(error)throw error;
   const row=data||{rating:1000,games_played:0,wins:0,draws:0,losses:0};
   set('royalIqRating',row.rating);
   set('royalIqGames',row.games_played);
   set('royalIqWins',row.wins);
   set('royalIqDraws',row.draws);
   set('royalIqLosses',row.losses);
   if(statusEl)statusEl.textContent='پلەی ROYAL IQ ـت تەنها بە یارییە ئۆنلاینە پشتڕاستکراوەکان دەگۆڕێت.';
  }else{
   set('royalIqRating','1000');set('royalIqGames','0');set('royalIqWins','0');set('royalIqDraws','0');set('royalIqLosses','0');
   if(statusEl)statusEl.textContent='بۆ بینینی پلە و ئەنجامەکانی خۆت بچۆ ژوورەوە.';
  }
  const {data:leaders,error:leaderError}=await supabase.from('royal_chess_leaderboard').select('user_id,display_name,rating,games_played').order('rating',{ascending:false}).order('games_played',{ascending:false}).limit(10);
  if(leaderError)throw leaderError;
  const list=$('royalIqLeaderboard');
  if(list){
   list.replaceChildren();
   if(!leaders?.length){const li=document.createElement('li');li.textContent='هێشتا هیچ یاریزانێک تۆماری یاری نییە.';list.append(li)}
   (leaders||[]).forEach((p,i)=>{const li=document.createElement('li');const name=document.createElement('b');name.textContent=(p.display_name||'ROYAL Player');const score=document.createElement('span');score.textContent=Number(p.rating).toLocaleString('en-US')+' IQ';li.append(name,score);list.append(li)});
  }
 }catch(e){
  if(statusEl)statusEl.textContent='بۆ چالاککردنی ROYAL IQ، SQL ـی فایلەکەی ROYAL IQ لە Supabase جێبەجێ بکە.';
  const list=$('royalIqLeaderboard');if(list){list.replaceChildren();const li=document.createElement('li');li.textContent='لیستی یاریزانان دوای دامەزراندنی بنکەدراوە دەردەکەوێت.';list.append(li)}
 }
}
const ROYAL_ONLINE_FUNCTION='clever-handler';
window.ROYAL_ONLINE_REQUEST=async(payload)=>{
 const {data:{session}}=await supabase.auth.getSession();
 if(!session?.access_token)throw new Error('بۆ یاری ئۆنلاین بچۆ ژوورەوە.');
 const {data,error}=await supabase.functions.invoke(ROYAL_ONLINE_FUNCTION,{body:payload});
 if(error)throw new Error(error.message||'پەیوەندی بە سێرڤەر سەرکەوتوو نەبوو.');
 if(data?.error)throw new Error(data.error);
 return data;
};
async function refresh(){
 const {data:{session}}=await supabase.auth.getSession();
 await loadRoyalIq(session?.user||null);
 const box=$('royalAuth'); if(!box)return;
 if(!session){$('authIdentity').textContent='بۆ بینینی جزدان بچۆ ژوورەوە';balance('— — —');return}
 const u=session.user;
 $('authIdentity').textContent=u.email||u.phone||u.user_metadata?.full_name||'هەژماری Royal';
 $('profileName').value=u.user_metadata?.display_name||u.user_metadata?.full_name||'';
 $('profileAvatar').src=u.user_metadata?.avatar_url||$('profileAvatar').src;
 if($('accountAvatarPreview')&&u.user_metadata?.avatar_url)$('accountAvatarPreview').src=u.user_metadata.avatar_url;
 if($('accountDisplayName')&&!$('accountDisplayName').value)$('accountDisplayName').value=u.user_metadata?.display_name||u.user_metadata?.full_name||'';
 const {data,error}=await supabase.from('royal_wallets').select('balance').eq('user_id',u.id).maybeSingle();
 if(error){status('هەژمارەکەت پەیوەستە؛ بۆ دروستبوونی جزدان SQL ـی ROYAL GAME پێویستە.');balance('—');}
 else balance(data?.balance??0);
}
$('googleSignIn')?.addEventListener('click',()=>royalGoogleSignIn(status));
$('appleSignIn')?.addEventListener('click',async()=>{status('دەچیتە Apple...');const {error}=await supabase.auth.signInWithOAuth({provider:'apple',options:{redirectTo:location.origin+location.pathname}});if(error)status(error.message)});
$('emailSignIn')?.addEventListener('click',async()=>{const email=$('authEmail').value.trim();if(!email){status('ئیمەیڵەکەت بنووسە.');return}status('کۆدی چوونەژوورەوە دەنێردرێت...');const {error}=await supabase.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+location.pathname}});status(error?error.message:'لینکی چوونەژوورەوە بۆ ئیمەیڵەکەت نێردرا.')});
$('phoneSend')?.addEventListener('click',async()=>{const phone=$('authPhone').value.trim();if(!/^\+[1-9]\d{7,14}$/.test(phone)){status('ژمارەکە بە کۆدی وڵات بنووسە، وەک +964...');return}const {error}=await supabase.auth.signInWithOtp({phone});status(error?error.message:'کۆدی SMS نێردرا.')});
$('phoneVerify')?.addEventListener('click',async()=>{const phone=$('authPhone').value.trim(),token=$('authOtp').value.trim();const {error}=await supabase.auth.verifyOtp({phone,token,type:'sms'});status(error?error.message:'چوونەژوورەوە سەرکەوتوو بوو.');if(!error)refresh()});
$('signOut')?.addEventListener('click',async()=>{await supabase.auth.signOut();status('لە هەژمارەکەت دەرچوویت.');refresh()});

$('profilePhoto')?.addEventListener('change',e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>5*1024*1024){status('وێنەکە دەبێت لە ٥ مێگابایت کەمتر بێت.');e.target.value='';return}if(!['image/jpeg','image/png','image/webp'].includes(f.type)){status('تەنها JPG، PNG یان WEBP قبوڵە.');e.target.value='';return}$('profileAvatar').src=URL.createObjectURL(f)});
$('saveProfile')?.addEventListener('click',async()=>{
 const {data:{user}}=await supabase.auth.getUser();
 if(!user){status('سەرەتا بچۆ ژوورەوە.');return}
 const name=$('profileName').value.trim();
 if(!name){status('ناوی یاریزان بنووسە.');return}
 let avatar=user.user_metadata?.avatar_url||null;
 const file=$('profilePhoto').files?.[0];
 if(file){
   status('وێنەکە بار دەکرێت...');
   const ext=file.type==='image/png'?'png':file.type==='image/webp'?'webp':'jpg';
   const path=user.id+'/avatar.'+ext;
   const {error:upErr}=await supabase.storage.from('royal-avatars').upload(path,file,{upsert:true,contentType:file.type,cacheControl:'3600'});
   if(upErr){status('بارکردنی وێنە سەرکەوتوو نەبوو: '+upErr.message+' — SQL ـی profile setup جێبەجێ بکە.');return}
   const {data}=supabase.storage.from('royal-avatars').getPublicUrl(path);
   avatar=data.publicUrl+'?v='+Date.now();
 }
 const {error}=await supabase.auth.updateUser({data:{display_name:name,avatar_url:avatar}});
 if(error){status('پڕۆفایل نوێ نەکرایەوە: '+error.message);return}
 $('authIdentity').textContent=name;
 if(avatar)$('profileAvatar').src=avatar;
 status('پڕۆفایلەکەت پاشەکەوت کرا.');$('profilePhoto').value='';
});

async function royalFriendsAction(payload){return await window.ROYAL_ONLINE_REQUEST(payload)}
async function royalFriendsRefresh(){
 const statusEl=$('friendsStatus');const say=s=>{if(statusEl)statusEl.textContent=s};
 try{
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){say('سەرەتا بچۆ ژوورەوە.');return}
  const data=await royalFriendsAction({action:'friends_list'});
  if($('royalUsername')&&data.my_username)$('royalUsername').value=data.my_username;
  const list=$('royalFriendsList');if(list)list.replaceChildren();
  (data.friends||[]).forEach(item=>{
   const row=document.createElement('div');row.className='royal-friend-row';
   const name=document.createElement('b');name.textContent='@'+(item.player?.username||'یاریزان');
   const info=document.createElement('span');info.textContent=item.status==='accepted'?'هاوڕێ':'داوای نێردراو';
   row.append(name,info);
   if(item.status==='accepted'){
    const invite=document.createElement('button');invite.textContent='♟ بانگهێشت + 🎙 دەنگ';
    invite.onclick=async()=>{try{await royalFriendsAction({action:'friend_invite',user_id:item.player.user_id});await window.ROYAL_VOICE_INVITE(item.player.user_id);say('بانگهێشتی شەترەنج و دەنگ نێردرا.');}catch(e){say('بانگهێشتی یاری نێردرا؛ بەشی دەنگ: '+(e.message||'هەڵە'))}};
    row.append(invite);
   }else if(item.addressee_id===user.id){
    const accept=document.createElement('button');accept.textContent='قبوڵکردن';
    accept.onclick=async()=>{try{await royalFriendsAction({action:'friend_request',user_id:item.requester_id});await royalFriendsRefresh();say('هاوڕێیەتی قبوڵ کرا.')}catch(e){say(e.message)}};
    row.append(accept);
   }
   list?.append(row);
  });
  const invites=$('royalFriendInvites');if(invites)invites.replaceChildren();
  (data.invites||[]).forEach(inv=>{
   const row=document.createElement('div');row.className='royal-friend-row';
   const label=document.createElement('b');label.textContent='بانگهێشتی یاریی شەترەنج';
   const accept=document.createElement('button');accept.textContent='قبوڵکردن و دەستپێکردن';
   accept.onclick=async()=>{try{const result=await royalFriendsAction({action:'friend_invite_accept',invite_id:inv.id});window.ROYAL_FRIEND_ROOM=result;window.dispatchEvent(new CustomEvent('royal-friend-room',{detail:result}));say('بانگهێشت قبوڵ کرا.');}catch(e){say(e.message)}};
   const decline=document.createElement('button');decline.textContent='ڕەتکردنەوە';
   decline.onclick=async()=>{try{await royalFriendsAction({action:'friend_invite_decline',invite_id:inv.id});await royalFriendsRefresh()}catch(e){say(e.message)}};
   row.append(label,accept,decline);invites?.append(row);
  });
 }catch(e){say(e.message||'بارکردنی هاوڕێکان سەرکەوتوو نەبوو.')}
}
$('saveRoyalUsername')?.addEventListener('click',async()=>{
 const username=$('royalUsername')?.value.trim()||'';
 try{const r=await royalFriendsAction({action:'username_set',username});$('royalUsername').value=r.username;$('friendsStatus').textContent='Username ـەکەت پاشەکەوت کرا: @'+r.username;await royalFriendsRefresh()}
 catch(e){$('friendsStatus').textContent=e.message==='USERNAME_TAKEN'?'ئەم Username ـە پێشتر گیراوە.':e.message==='USERNAME_FORMAT'?'٣ تا ٢٠ پیت؛ تەنها A-Z، 0-9 و _ بەکاربهێنە.':e.message}
});
$('friendSearchBtn')?.addEventListener('click',async()=>{
 const username=$('friendUsernameSearch')?.value.trim()||'',out=$('friendSearchResult');out.textContent='گەڕان...';
 try{const r=await royalFriendsAction({action:'friend_search',username});out.replaceChildren();
  if(!r.player){out.textContent='هیچ یاریزانێک بەو Username ـە نەدۆزرایەوە.';return}
  const label=document.createElement('b');label.textContent='@'+r.player.username+' ';
  const btn=document.createElement('button');btn.textContent='ناردنی داوای هاوڕێیەتی';
  btn.onclick=async()=>{try{await royalFriendsAction({action:'friend_request',user_id:r.player.user_id});out.textContent='داوای هاوڕێیەتی نێردرا.';await royalFriendsRefresh()}catch(e){out.textContent=e.message}};
  out.append(label,btn);
 }catch(e){out.textContent=e.message||'گەڕان سەرکەوتوو نەبوو.'}
});
$('refreshRoyalFriends')?.addEventListener('click',royalFriendsRefresh);
window.ROYAL_FRIENDS_REFRESH=royalFriendsRefresh;
window.addEventListener('royal-friend-room',e=>{
 const room=e.detail;if(!room?.room?.id)return;
 const status=$('friendsStatus');if(status)status.textContent='پەیوەندی بە یاری دەکرێت...';
 window.dispatchEvent(new CustomEvent('royal-start-friend-game',{detail:room}));
});
supabase.auth.onAuthStateChange((event,session)=>{setTimeout(refresh,0);if(session?.user&&window.ROYAL_VOICE_READY)window.ROYAL_VOICE_READY(session.user).catch(()=>{});else if(!session?.user&&window.ROYAL_VOICE_SIGNOUT)window.ROYAL_VOICE_SIGNOUT();if(event==='PASSWORD_RECOVERY'){$('accountPanel')?.classList.remove('hidden');$('recoveryBox')?.classList.remove('hidden');accountStatus('وشەی نهێنیی نوێ بنووسە و پاشەکەوتی بکە.');}else if(session?.user)$('accountPanel')?.classList.add('hidden');window.dispatchEvent(new CustomEvent('royal-auth-changed',{detail:{signedIn:!!session?.user}}))});
refresh();

window.ROYAL_REFRESH=refresh;

/* ROYAL voice invitations: one-to-one live WebRTC audio, never recorded. */
let royalVoiceChannel=null,royalVoiceUser=null,royalVoicePeer=null,royalVoiceStream=null,royalVoiceCall=null,royalVoiceAudio=null,royalVoiceIncoming=null;
function royalVoicePanel(){
 let p=$('royalVoicePanel');if(p)return p;
 p=document.createElement('section');p.id='royalVoicePanel';p.className='royal-voice-panel hidden';p.setAttribute('aria-live','polite');
 p.innerHTML='<div class="royal-voice-top"><b id="royalVoiceTitle">🎙 پەیوەندی دەنگی</b><button type="button" id="royalVoiceClose" aria-label="داخستن">×</button></div><p id="royalVoiceStatus">ئامادەی پەیوەندی</p><div id="royalVoiceIncomingActions" class="royal-voice-actions hidden"><button type="button" id="royalVoiceAccept" class="gold">قبوڵکردن و قسەکردن</button><button type="button" id="royalVoiceDecline">ڕەتکردنەوە</button></div><div id="royalVoiceControls" class="royal-voice-controls hidden"><button type="button" id="royalVoiceMute">🎙 داخستنی مایکرۆفۆن</button><label>دەنگی هاوڕێ <input id="royalVoiceVolume" type="range" min="0" max="100" value="85"></label><button type="button" id="royalVoiceHangup">📴 کۆتایی پەیوەندی</button></div><audio id="royalVoiceAudio" autoplay playsinline></audio>';
 document.body.append(p);royalVoiceAudio=$('royalVoiceAudio');
 $('royalVoiceClose').onclick=()=>p.classList.add('hidden');
 $('royalVoiceDecline').onclick=()=>{royalVoiceIncoming=null;p.classList.add('hidden');$('royalVoiceStatus').textContent='بانگهێشتەکە ڕەتکرایەوە.'};
 $('royalVoiceAccept').onclick=()=>royalVoiceAcceptCall();
 $('royalVoiceMute').onclick=()=>{if(!royalVoiceStream)return;const track=royalVoiceStream.getAudioTracks()[0];if(!track)return;track.enabled=!track.enabled;$('royalVoiceMute').textContent=track.enabled?'🎙 داخستنی مایکرۆفۆن':'🎙 کردنەوەی مایکرۆفۆن'};
 $('royalVoiceVolume').oninput=e=>{if(royalVoiceAudio)royalVoiceAudio.volume=Number(e.target.value)/100};
 $('royalVoiceHangup').onclick=()=>royalVoiceCleanup('پەیوەندی کۆتایی هات.');
 return p;
}
function royalVoiceShow(message){const p=royalVoicePanel();$('royalVoiceStatus').textContent=message;p.classList.remove('hidden')}
async function royalVoiceEnsureChannel(user){
 if(royalVoiceChannel&&royalVoiceUser===user.id)return;
 if(royalVoiceChannel)await supabase.removeChannel(royalVoiceChannel);
 royalVoiceUser=user.id;
 royalVoiceChannel=supabase.channel('royal-voice-'+user.id);
 royalVoiceChannel.on('broadcast',{event:'voice-invite'},({payload})=>{
  if(!payload?.peerId||payload.from===user.id||Date.now()-Number(payload.sentAt||0)>60000)return;
  royalVoiceIncoming=payload;
  royalVoiceShow('بانگهێشتی پەیوەندی دەنگی بۆ یاریکردن هاتووە. دەتەوێت قبوڵی بکەیت؟');
  $('royalVoiceTitle').textContent='🎙 بانگهێشتی دەنگی';
  $('royalVoiceIncomingActions').classList.remove('hidden');
  $('royalVoiceControls').classList.add('hidden');
 });
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('پەیوەندی دەنگی ئامادە نەبوو. دووبارە هەوڵ بدە.')),10000);
  royalVoiceChannel.subscribe(state=>{if(state==='SUBSCRIBED'){clearTimeout(timer);resolve()}else if(state==='CHANNEL_ERROR'||state==='TIMED_OUT'){clearTimeout(timer);reject(new Error('پەیوەندی بە خزمەتگوزاری دەنگ سەرکەوتوو نەبوو.'))}});
 });
}
function royalVoiceSetCall(call){
 royalVoiceCall=call;
 call.on('stream',stream=>{
  royalVoiceAudio=$('royalVoiceAudio');royalVoiceAudio.srcObject=stream;royalVoiceAudio.volume=Number($('royalVoiceVolume')?.value||85)/100;
  royalVoiceAudio.play().catch(()=>{});
  $('royalVoiceTitle').textContent='🔊 پەیوەندی دەنگی چالاکە';
  $('royalVoiceStatus').textContent='ئێستا دەتوانن لە کاتی یاری قسە بکەن.';
  $('royalVoiceIncomingActions').classList.add('hidden');$('royalVoiceControls').classList.remove('hidden');
  $('royalVoicePanel').classList.remove('hidden');
 });
 call.on('close',()=>royalVoiceCleanup('پەیوەندی داخرا.'));
 call.on('error',()=>royalVoiceCleanup('پەیوەندی دەنگی تێکچوو.'));
}
async function royalVoiceGetMic(){
 if(!navigator.mediaDevices?.getUserMedia)throw new Error('مایکرۆفۆن لەم وێبگەڕەدا بەردەست نییە.');
 royalVoiceStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
}
async function royalVoiceAcceptCall(){
 const invite=royalVoiceIncoming;if(!invite)return;
 try{
  if(!window.Peer)throw new Error('خزمەتگوزاری پەیوەندی دەنگ بار نەبوو.');
  $('royalVoiceStatus').textContent='داوای مایکرۆفۆن دەکرێت...';
  await royalVoiceGetMic();
  royalVoicePeer=new window.Peer();
  royalVoicePeer.on('open',()=>{const call=royalVoicePeer.call(invite.peerId,royalVoiceStream,{metadata:{kind:'royal-chess-voice'}});if(!call){royalVoiceCleanup('پەیوەندی بە هاوڕێکەت نەکرا.');return}royalVoiceSetCall(call)});
  royalVoicePeer.on('error',e=>royalVoiceCleanup('هەڵەی پەیوەندی: '+(e?.type||'دووبارە هەوڵ بدە')));
  $('royalVoiceIncomingActions').classList.add('hidden');$('royalVoiceStatus').textContent='پەیوەندی دەکرێت...';
 }catch(e){royalVoiceCleanup(e.message||'مایکرۆفۆن بەردەست نییە.')}
}
function royalVoiceCleanup(message){
 const oldCall=royalVoiceCall,oldPeer=royalVoicePeer,oldStream=royalVoiceStream;
 royalVoiceCall=null;royalVoicePeer=null;royalVoiceStream=null;royalVoiceIncoming=null;
 try{oldCall?.close()}catch(e){}
 try{oldPeer?.destroy()}catch(e){}
 oldStream?.getTracks().forEach(t=>t.stop());
 if(royalVoiceAudio){royalVoiceAudio.pause();royalVoiceAudio.srcObject=null}
 const p=$('royalVoicePanel');if(p){$('royalVoiceStatus').textContent=message;$('royalVoiceControls').classList.add('hidden');$('royalVoiceIncomingActions').classList.add('hidden');}
}
window.ROYAL_VOICE_READY=async user=>{try{await royalVoiceEnsureChannel(user)}catch(e){console.warn('ROYAL voice signaling unavailable',e)}};
window.ROYAL_VOICE_SIGNOUT=()=>{royalVoiceCleanup('لە هەژمارەکەت دەرچوویت.');if(royalVoiceChannel)supabase.removeChannel(royalVoiceChannel);royalVoiceChannel=null;royalVoiceUser=null};
window.ROYAL_VOICE_INVITE=async targetId=>{
 const {data:{user}}=await supabase.auth.getUser();
 if(!user)throw new Error('بۆ بانگهێشتکردنی دەنگی بچۆ ژوورەوە.');
 if(!targetId||targetId===user.id)throw new Error('ناتوانیت خۆت بانگهێشت بکەیت.');
 if(!window.Peer)throw new Error('خزمەتگوزاری دەنگ بار نەبوو؛ پەڕەکە نوێ بکەرەوە.');
 await royalVoiceEnsureChannel(user);
 if(royalVoicePeer)royalVoiceCleanup('بانگهێشتی نوێ...');
 royalVoicePeer=new window.Peer();
 const peer=royalVoicePeer;
 const peerId=await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('سێرڤەری پەیوەندی دەنگ وەڵامی نەدایەوە.')),12000);
  peer.on('open',id=>{clearTimeout(timer);resolve(id)});
  peer.on('error',e=>{clearTimeout(timer);reject(new Error('پەیوەندی دەنگ سەرکەوتوو نەبوو: '+(e?.type||'هەڵە')))});
 });
 peer.on('call',async call=>{
  try{await royalVoiceGetMic();call.answer(royalVoiceStream);royalVoiceSetCall(call)}
  catch(e){royalVoiceCleanup(e.message||'ڕێگەپێدانی مایکرۆفۆن نەدرا.')}
 });
 const {error}=await royalVoiceChannel.send({type:'broadcast',event:'voice-invite',payload:{from:user.id,peerId,sentAt:Date.now()}});
 if(error){royalVoiceCleanup('ناردنی بانگهێشتی دەنگ سەرکەوتوو نەبوو.');throw new Error('ناردنی بانگهێشتی دەنگ سەرکەوتوو نەبوو.')}
 royalVoiceShow('بانگهێشتی دەنگ نێردرا؛ چاوەڕێی قبوڵکردنی هاوڕێکەتە.');
 $('royalVoiceTitle').textContent='🎙 چاوەڕوانی هاوڕێ';
 $('royalVoiceIncomingActions').classList.add('hidden');$('royalVoiceControls').classList.add('hidden');
};


supabase.auth.getUser().then(({data:{user}})=>{if(user)window.ROYAL_VOICE_READY(user)}).catch(()=>{});
