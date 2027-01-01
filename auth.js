import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const SUPABASE_URL='https://yljtcuinqwtdmjvywvkx.supabase.co';
const SUPABASE_KEY='sb_publishable_Gw1Tp2xut_FtJNmaLIB-Ew_uxCryKMD';
const supabase=createClient(SUPABASE_URL,SUPABASE_KEY);
window.ROYAL_HAS_SESSION=async()=>{const {data:{session}}=await supabase.auth.getSession();return !!session?.user};
window.ROYAL_REQUIRE_AUTH=async()=>{const {data:{session}}=await supabase.auth.getSession();if(session?.user)return true;const shop=document.getElementById('shopOpen');if(shop)shop.click();setTimeout(()=>{document.getElementById('royalAuth')?.scrollIntoView({behavior:'smooth',block:'start'});document.getElementById('authStatus').textContent='بۆ یاریکردن، سەرەتا بە Google یان ئیمەیڵ یان ژمارەی مۆبایل بچۆ ژوورەوە.';},120);return false};
const $=id=>document.getElementById(id);
const accountStatus=(s)=>{const el=$('accountStatus');if(el)el.textContent=s;status(s)};
$('accountOpen')?.addEventListener('click',()=>{$('accountPanel')?.classList.remove('hidden');$('accountEmail')?.focus()});
$('accountClose')?.addEventListener('click',()=>{$('accountPanel')?.classList.add('hidden')});
$('accountCreate')?.addEventListener('click',async()=>{
 const email=$('accountEmail').value.trim(),password=$('accountPassword').value;
 if(!email||!password){accountStatus('ئیمەیڵ و وشەی نهێنی پڕ بکەرەوە.');return}
 if(password.length<6){accountStatus('وشەی نهێنی دەبێت لانیکەم ٦ پیت بێت.');return}
 accountStatus('هەژمارەکەت دروست دەکرێت...');
 const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:location.origin+location.pathname}});
 if(error){accountStatus('هەڵە: '+error.message);return}
 if(data.session){accountStatus('هەژمارەکەت دروست بوو و چوویتە ژوورەوە.');$('accountPanel').classList.add('hidden');window.dispatchEvent(new CustomEvent('royal-auth-changed',{detail:{signedIn:true}}));refresh()}
 else accountStatus('هەژمارەکەت دروست بوو. ئیمەیڵەکەت بپشکنە بۆ پشتڕاستکردنەوە، پاشان بچۆ ژوورەوە.');
});
$('accountLogin')?.addEventListener('click',async()=>{
 const email=$('accountEmail').value.trim(),password=$('accountPassword').value;
 if(!email||!password){accountStatus('ئیمەیڵ و وشەی نهێنی بنووسە.');return}
 accountStatus('چوونەژوورەوە...');
 const {data,error}=await supabase.auth.signInWithPassword({email,password});
 if(error){accountStatus('چوونەژوورەوە سەرکەوتوو نەبوو: '+error.message);return}
 accountStatus('بە سەرکەوتوویی چوویتە ژوورەوە.');$('accountPanel').classList.add('hidden');window.dispatchEvent(new CustomEvent('royal-auth-changed',{detail:{signedIn:true}}));refresh();
});
$('accountGoogle')?.addEventListener('click',async()=>{accountStatus('دەچیتە Google...');const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});if(error)accountStatus(error.message)});
$('accountApple')?.addEventListener('click',async()=>{accountStatus('دەچیتە Apple...');const {error}=await supabase.auth.signInWithOAuth({provider:'apple',options:{redirectTo:location.origin+location.pathname}});if(error)accountStatus(error.message)});

const status=(s)=>{const el=$('authStatus');if(el)el.textContent=s};
const balance=(n)=>{const el=document.querySelector('.coin-wallet strong');if(el)el.textContent=Number(n||0).toLocaleString('en-US')+' 🪙'};
async function refresh(){
 const {data:{session}}=await supabase.auth.getSession();
 const box=$('royalAuth'); if(!box)return;
 if(!session){$('authIdentity').textContent='بۆ بینینی جزدان بچۆ ژوورەوە';balance('— — —');return}
 const u=session.user;
 $('authIdentity').textContent=u.email||u.phone||u.user_metadata?.full_name||'هەژماری Royal';
 $('profileName').value=u.user_metadata?.display_name||u.user_metadata?.full_name||'';
 $('profileAvatar').src=u.user_metadata?.avatar_url||$('profileAvatar').src;
 const {data,error}=await supabase.from('royal_wallets').select('balance').eq('user_id',u.id).maybeSingle();
 if(error){status('هەژمارەکەت پەیوەستە؛ بۆ دروستبوونی جزدان SQL ـی ROYAL GAME پێویستە.');balance('—');}
 else balance(data?.balance??0);
}
$('googleSignIn')?.addEventListener('click',async()=>{status('دەچیتە Google...');const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}});if(error)status(error.message)});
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

supabase.auth.onAuthStateChange((_event,session)=>{setTimeout(refresh,0);if(session?.user)$('accountPanel')?.classList.add('hidden');window.dispatchEvent(new CustomEvent('royal-auth-changed',{detail:{signedIn:!!session?.user}}))});
refresh();
