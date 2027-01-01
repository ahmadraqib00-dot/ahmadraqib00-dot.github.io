import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
const SUPABASE_URL='https://yljtcuinqwtdmjvywvkx.supabase.co';
const SUPABASE_KEY='sb_publishable_Gw1Tp2xut_FtJNmaLIB-Ew_uxCryKMD';
const supabase=createClient(SUPABASE_URL,SUPABASE_KEY);
const $=id=>document.getElementById(id);
const status=(s)=>{const el=$('authStatus');if(el)el.textContent=s};
const balance=(n)=>{const el=document.querySelector('.coin-wallet strong');if(el)el.textContent=Number(n||0).toLocaleString('en-US')+' 🪙'};
async function refresh(){
 const {data:{session}}=await supabase.auth.getSession();
 const box=$('royalAuth'); if(!box)return;
 if(!session){$('authIdentity').textContent='بۆ بینینی جزدان بچۆ ژوورەوە';balance('— — —');return}
 const u=session.user;
 $('authIdentity').textContent=u.email||u.phone||u.user_metadata?.full_name||'هەژماری Royal';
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
supabase.auth.onAuthStateChange(()=>setTimeout(refresh,0));
refresh();
