import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
const here=path.dirname(fileURLToPath(import.meta.url));
const mobile=path.resolve(here,'..');
const root=path.resolve(mobile,'..');
const out=path.join(mobile,'www');
await fs.rm(out,{recursive:true,force:true});
await fs.mkdir(out,{recursive:true});
const excluded=new Set(['.git','.github','android','mobile','node_modules','supabase','.well-known']);
async function copyTree(src,dst,rel=''){
  for(const ent of await fs.readdir(src,{withFileTypes:true})){
    if(!rel && excluded.has(ent.name)) continue;
    if(['.DS_Store','Thumbs.db'].includes(ent.name)) continue;
    const a=path.join(src,ent.name),b=path.join(dst,ent.name);
    if(ent.isDirectory()){await fs.mkdir(b,{recursive:true});await copyTree(a,b,path.join(rel,ent.name));}
    else if(!/\.(?:js|html)$/.test(ent.name)){await fs.copyFile(a,b);}
  }
}
await copyTree(root,out);

let html=await fs.readFile(path.join(root,'index.html'),'utf8');
html=html.replace(/<script[^>]+pagead2\.googlesyndication[^>]*><\/script>/gi,'')
 .replace(/<script type="importmap">[\s\S]*?<\/script>/i,'')
 .replace(/<script[^>]+peerjs[^>]*><\/script>/gi,'')
 .replace(/<script>\s*\(adsbygoogle[\s\S]*?<\/script>/gi,'')
 .replace(/<article class="game-card">[\s\S]*?ROYAL DOMINOS[\s\S]*?<\/article>/i,'')
 .replace(/<article class="orbit-game orbit-domino">[\s\S]*?<\/article>/i,'')
 .replace(/<article class="orbit-game orbit-dama">[\s\S]*?<\/article>/i,'')
 .replace(/<article class="game-card dama-card">[\s\S]*?<\/article>/i,'')
 .replace(/<section id="damaScreen"[\s\S]*?<\/section>/i,'')
 .replace(/<button id="flip">[\s\S]*?<\/button>/i,'')
 .replace(/<div class="actions">[\s\S]*?<\/div>/i,'')
 .replace(/<div class="stage-kicker">[^<]*<\/div>/,'<div class="stage-kicker">♛ ROYALCHESS · KURDISH CHESS ♛</div>')
 .replace(/<p id="intro" class="stage-subtitle">[\s\S]*?<\/p>/,'<p id="intro" class="stage-subtitle">شەترەنجی پاشایان؛ یاریی ئۆنلاین و هاوڕێکان</p>')
 .replace(/<div class="stage-footer">[\s\S]*?<\/div>/,'<div class="stage-footer">✦ شەترەنجی پاشایان • بە ڕۆحی کوردی ✦</div>')
 .replace(/<script type="module" src="\.\/app\.js[^>]*><\/script>/,'<script type="module" src="./peer.bundle.js"></script><script type="module" src="./app.bundle.js"></script>')
 .replace(/<script type="module" src="\.\/auth\.js[^>]*><\/script>/,'<script type="module" src="./bridge.bundle.js"></script><script type="module" src="./auth.bundle.js"></script>')
 .replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="ROYALCHESS — ئەپی سەربەخۆی شەترەنجی ئۆنلاین">')
 .replace(/<title>[^<]*<\/title>/,'<title>ROYALCHESS KURDSTAN</title>');
html=html.replace('</head>','<link rel="stylesheet" href="./mobile.css"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"></head>');
html=html.replace('</body>','<script type="module" src="./mobile-shell.js"></script></body>');
await fs.copyFile(path.join(mobile,'mobile.css'),path.join(out,'mobile.css'));
await fs.mkdir(path.join(out,'assets'),{recursive:true});
await fs.copyFile(path.join(mobile,'assets','royalchess-icon.svg'),path.join(out,'assets','royalchess-icon.svg'));
html=html.replace('</head>','<link rel="icon" type="image/svg+xml" href="./assets/royalchess-icon.svg"><link rel="apple-touch-icon" href="./assets/royalchess-icon.svg"></head>');
await fs.copyFile(path.join(mobile,'mobile-shell.js'),path.join(out,'mobile-shell.js'));
await fs.writeFile(path.join(out,'index.html'),html);

let app=await fs.readFile(path.join(root,'app.js'),'utf8');
app=app.replace("https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js","chess.js");
app=app.replace("if(!window.royalChess3D)window.royalChess3D=initRoyalChess3D($('board'),tap);","if(!window.royalChess3D)window.royalChess3D=initRoyalChess3D($('board'),tap);window.royalChess3D.setQuality?.($('graphicsQuality')?.value||'high');");
await fs.writeFile(path.join(mobile,'app.mobile.entry.js'),app);
let chess3d=await fs.readFile(path.join(root,'chess3d.js'),'utf8');
chess3d=chess3d.replace("https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/controls/OrbitControls.js","three/addons/controls/OrbitControls.js");
chess3d=chess3d.replace('return{update,dispose(){cancelAnimationFrame(frame);observer.disconnect();controls.dispose();renderer.dispose()}}','return{update,setQuality(level){const dpr=window.devicePixelRatio||1;const ratio=level===\'low\'?Math.min(dpr,1):level===\'balanced\'?Math.min(dpr,1.45):Math.min(dpr,2.15);renderer.setPixelRatio(ratio);renderer.shadowMap.enabled=level!==\'low\';renderer.shadowMap.type=level===\'high\'?THREE.PCFSoftShadowMap:THREE.BasicShadowMap;renderer.setSize(Math.max(280,container.clientWidth||320),Math.max(280,container.clientHeight||container.clientWidth||320),false)},dispose(){cancelAnimationFrame(frame);observer.disconnect();controls.dispose();renderer.dispose()}}');
await fs.writeFile(path.join(mobile,'chess3d.js'),chess3d);
let auth=await fs.readFile(path.join(root,'auth.js'),'utf8');
auth=auth.replace("https://esm.sh/@supabase/supabase-js@2","@supabase/supabase-js")
 .replace("const redirectTo='https://ahmadraqib00-dot.github.io/';","const redirectTo=window.ROYAL_AUTH_REDIRECT;")
 .replaceAll('location.origin+location.pathname','window.ROYAL_AUTH_REDIRECT')
 .replace('detectSessionInUrl:true','detectSessionInUrl:false')
 .replace("const {error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo,queryParams:{prompt:'select_account'}}});",
 "const native=!!window.ROYAL_OPEN_OAUTH;const {data,error}=await supabase.auth.signInWithOAuth({provider:'google',options:{redirectTo,queryParams:{prompt:'select_account'},...(native?{skipBrowserRedirect:true}:{})}});if(!error&&native&&data?.url)await window.ROYAL_OPEN_OAUTH(data.url);");
if(auth.includes('location.origin')||auth.includes('ahmadraqib00-dot.github.io'))throw new Error('Native auth still contains a website redirect; refusing to build.');
auth += `
window.addEventListener('royal-native-auth-url', async (event) => {
  try {
    const callback = new URL(event.detail.url);
    const params = new URLSearchParams(callback.hash.slice(1) || callback.search.slice(1));
    let result;
    if (params.get('code')) result = await supabase.auth.exchangeCodeForSession(params.get('code'));
    else if (params.get('access_token') && params.get('refresh_token')) result = await supabase.auth.setSession({access_token:params.get('access_token'),refresh_token:params.get('refresh_token')});
    if (result?.error) throw result.error;
    if (result?.data?.session) window.dispatchEvent(new CustomEvent('royal-auth-changed',{detail:{signedIn:true}}));
  } catch (error) { status('چوونەژوورەوەی ئەپ تەواو نەبوو: '+(error?.message||'هەڵەی نەناسراو')); }
});
`;
await fs.writeFile(path.join(mobile,'auth.mobile.entry.js'),auth);
await fs.writeFile(path.join(mobile,'peer.mobile.entry.js'),"import Peer from 'peerjs';\nwindow.Peer=Peer;\n");
await fs.writeFile(path.join(mobile,'bridge.mobile.entry.js'),`import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Browser } from '@capacitor/browser';
window.ROYAL_OPEN_OAUTH = async (url) => Browser.open({ url });
window.ROYAL_AUTH_REDIRECT = Capacitor.isNativePlatform() ? 'royalchess://auth/callback' : 'https://ahmadraqib00-dot.github.io/';
if (Capacitor.isNativePlatform()) {
  const deliver = (url) => window.dispatchEvent(new CustomEvent('royal-native-auth-url',{detail:{url}}));
  App.addListener('appUrlOpen', async ({url}) => { await Browser.close().catch(() => {}); deliver(url); });
  App.getLaunchUrl().then((launch) => { if (launch?.url) deliver(launch.url); }).catch(() => {});
}
`);
await build({entryPoints:[path.join(mobile,'app.mobile.entry.js')],outfile:path.join(out,'app.bundle.js'),bundle:true,format:'esm',target:'es2022',minify:true});
await build({entryPoints:[path.join(mobile,'auth.mobile.entry.js')],outfile:path.join(out,'auth.bundle.js'),bundle:true,format:'esm',target:'es2022',minify:true});
await build({entryPoints:[path.join(mobile,'peer.mobile.entry.js')],outfile:path.join(out,'peer.bundle.js'),bundle:true,format:'esm',target:'es2022',minify:true});
await build({entryPoints:[path.join(mobile,'bridge.mobile.entry.js')],outfile:path.join(out,'bridge.bundle.js'),bundle:true,format:'esm',target:'es2022',minify:true});
console.log('Bundled local chess, 3D renderer, Supabase and PeerJS assets into mobile/www.');
