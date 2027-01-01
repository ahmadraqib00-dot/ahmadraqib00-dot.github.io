const $ = (id) => document.getElementById(id);
async function bootRoyalMobile(){
  const card=$('accountPanel')?.querySelector('.account-card');
  if(card && !card.querySelector('.account-brand-panel')){
    const close=card.querySelector('.account-close');
    card.querySelector('.account-crown')?.remove();
    const brand=document.createElement('div'); brand.className='account-brand-panel';
    brand.innerHTML='<div class="account-brand-crown"><span>♛</span></div><h2>ROYALCHESS KURDSTAN</h2><p>شانشینی شەترەنج<br>یاری بکە، پاڵەوان ببە</p><div class="brand-kurdish">بە ڕۆحی کوردستان</div><div class="flag-mini"><i></i><i></i><i></i></div>';
    const form=document.createElement('div'); form.className='account-form-panel';
    const brandNodes=new Set([card.querySelector('.account-profile-pick')].filter(Boolean));
    const nodes=[...card.children];
    for(const node of nodes){if(node===close)continue;(brandNodes.has(node)?brand:form).append(node);}
    card.replaceChildren(...[close,brand,form].filter(Boolean));
  }
  const welcome=$('welcome');
  if(welcome){
    welcome.innerHTML='<div class="mobile-home-shell"><div class="mobile-brand"><div class="mobile-brand-mark"><span>♛</span></div><h1>ROYALCHESS KURDSTAN</h1><p>THE ROYAL CHESS EXPERIENCE</p><div class="mobile-flag-line"><i></i><i></i><i></i></div></div><div class="mobile-menu"><button class="menu-primary" data-native-mode="public"><span class="menu-icon">♛</span><span class="menu-copy">یاریی ئۆنلاین<small>FIND AN ONLINE OPPONENT</small></span><span>➜</span></button><button data-native-mode="ai"><span class="menu-icon">♞</span><span class="menu-copy">یاری دژ بە زیرەکی دەستکرد<small>PLAY AGAINST AI</small></span><span>➜</span></button><button data-native-mode="local"><span class="menu-icon">♟</span><span class="menu-copy">دوو کەس لە یەک ئامێر<small>LOCAL TWO PLAYER</small></span><span>➜</span></button><button data-native-mode="friends"><span class="menu-icon">♜</span><span class="menu-copy">یاری لەگەڵ هاوڕێکان<small>PLAY WITH FRIENDS</small></span><span>➜</span></button><button class="menu-secondary" id="mobileDama"><span class="menu-icon">◉</span><span class="menu-copy">ROYAL DAMA · دامە<small>PLAY CLASSIC DAMA</small></span><span>➜</span></button><button class="menu-secondary" id="mobileSettings"><span class="menu-icon">⚙</span><span class="menu-copy">ڕێکخستن و کوالێتی گرافیک<small>GRAPHICS · SOUND · LANGUAGE</small></span><span>➜</span></button><button class="menu-secondary" id="mobileSignOut"><span class="menu-icon">⇥</span><span class="menu-copy">دەرچوون لە هەژمار<small>SIGN OUT</small></span><span>➜</span></button></div><div class="mobile-menu-foot">♛　ROYALCHESS KURDSTAN　 ♛</div></div>';
    welcome.classList.add('hidden');
  }
  document.querySelector('.royal-header')?.remove();
  $('royalShop')?.classList.add('hidden');
  $('shopOpen')?.remove();
  $('accountClose')?.remove();
  const showGate=()=>{ $('welcome')?.classList.add('hidden'); $('gamehub')?.classList.add('hidden'); $('accountPanel')?.classList.remove('hidden'); };
  const showHome=()=>{ $('accountPanel')?.classList.add('hidden'); $('welcome')?.classList.remove('hidden'); };
  window.ROYAL_REQUIRE_AUTH=async()=>{const ok=await window.ROYAL_HAS_SESSION?.();if(!ok)showGate();return !!ok;};
  document.querySelectorAll('[data-native-mode]').forEach(button=>button.addEventListener('click',()=>{
    document.querySelector('[data-quick="'+button.dataset.nativeMode+'"]')?.click();
  }));
  $('mobileSettings')?.addEventListener('click',()=> $('settingsPanel')?.classList.remove('hidden'));
  $('mobileDama')?.addEventListener('click',()=> $('openDama')?.click());
  $('mobileSignOut')?.addEventListener('click',()=> $('signOut')?.click());
  const quality=$('graphicsQuality');
  if(quality){
    const saved=localStorage.getItem('royal-mobile-graphics');
    if(saved && ['high','balanced','low'].includes(saved)) quality.value=saved;
    document.body.dataset.graphics=quality.value;
    quality.addEventListener('change',()=>{localStorage.setItem('royal-mobile-graphics',quality.value);window.royalChess3D?.setQuality?.(quality.value);});
  }
  document.body.classList.add('royal-mobile-ready');
  const signedIn=await window.ROYAL_HAS_SESSION?.().catch(()=>false);
  if(signedIn)showHome();else showGate();
  window.addEventListener('royal-auth-changed',event=>{
    if(event.detail?.signedIn)showHome();else showGate();
  });
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bootRoyalMobile,{once:true});else bootRoyalMobile();