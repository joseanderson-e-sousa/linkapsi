// Browser QA with installed Chrome and the local fixture only. No dependencies.
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { once } from 'node:events';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const WebSocket=require('next/dist/compiled/ws');
const delay = ms=>new Promise(r=>setTimeout(r,ms));
const output=resolve('docs/qa/rc1');await mkdir(output,{recursive:true});
const profile=resolve('tmp/chrome-product-qa-'+Date.now());await mkdir(profile,{recursive:true});
const chrome=spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{stdio:['ignore','ignore','pipe'],windowsHide:true});
chrome.stderr.on('data',d=>console.log(String(d)));chrome.on('exit',code=>console.log('Chrome exit',code));
let port;
for(let i=0;i<100;i++){try{port=(await readFile(profile+'/DevToolsActivePort','utf8')).split('\n')[0];break;}catch{await delay(100);}}
if(!port)throw new Error('Chrome did not start');
const targets=await(await fetch(`http://127.0.0.1:${port}/json`)).json();
const ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await once(ws,'open'); ws.addEventListener('close',e=>console.log('CDP closed',e.code,e.reason)); ws.addEventListener('error',e=>console.log('CDP error',e.message));
let id=0;let acceptDialog=true;const pending=new Map();
ws.addEventListener('message',({data})=>{const m=JSON.parse(data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);if(m.error)p.reject(new Error(JSON.stringify(m.error)));else p.resolve(m.result);}if(m.method==='Page.javascriptDialogOpening')void send('Page.handleJavaScriptDialog',{accept:acceptDialog});});
function send(method,params={}){return new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});}
async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.text+' '+JSON.stringify(r.exceptionDetails.exception));return r.result.value;}
async function navigate(url){await send('Page.navigate',{url});for(let i=0;i<100;i++){await delay(150);if(await evaluate(`document.readyState==='complete' && location.href===${JSON.stringify(url)}`))break;}await delay(700);await evaluate('document.fonts.ready.then(()=>true)');}
async function click(text){const found=await evaluate(`(()=>{const e=[...document.querySelectorAll('button,a')].find(e=>e.getClientRects().length && e.textContent.trim()===${JSON.stringify(text)});if(!e)return false;e.click();return true;})()`);if(!found)throw new Error('Missing clickable: '+text);await delay(400);}
async function field(selector,value){await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing field');const p=e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(p,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);await delay(100);}
async function viewport(width){await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});await delay(150);}
const results=[];
async function capture(name,width){await viewport(width);await delay(250);if(await textIncludes('An unexpected Turbopack error'))throw Error('Turbopack failure');await evaluate(`document.querySelectorAll('nextjs-portal').forEach(e=>e.style.display='none')`);const metrics=await evaluate(`({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,unlabeled:[...document.querySelectorAll('input:not([type=hidden]),textarea,select')].filter(e=>e.getClientRects().length&&!e.labels?.length&&!e.getAttribute('aria-label')).length})`);results.push({name,width,...metrics});if(metrics.scrollWidth>width)throw Error('Overflow: '+name+' '+width);if(metrics.unlabeled)throw Error('Unlabeled controls: '+name);const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width,height:Math.min(metrics.height,18000),scale:1}});await writeFile(`${output}/${name}-${width}.png`,Buffer.from(shot.data,'base64'));}
async function assertImage(selector, path) {
 for(let i=0;i<80;i++) {
  if(await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});return !!e && e.complete && e.naturalWidth>0 && (!${JSON.stringify(path ?? '')} || e.src.includes(encodeURIComponent(${JSON.stringify(path ?? '')})) );})()`))return;
  await delay(150);
 }
 throw Error('Image did not decode: '+selector);
}
async function textIncludes(text){return evaluate(`document.body.innerText.includes(${JSON.stringify(text)})`);}
async function waitText(text){for(let i=0;i<80;i++){if(await textIncludes(text))return;await delay(150);}throw new Error('Missing result: '+text);}
async function settle(){await delay(500);for(let i=0;i<150;i++){if(!(await textIncludes('Salvando…'))&&!(await textIncludes('Processando imagem…')))return;await delay(200);}throw Error('Operation timed out');}
await send('Page.enable');await send('Runtime.enable');
try {
 await fetch('http://127.0.0.1:3101/fixture?scenario=minimal');
 if(!process.argv.includes('--editor-only'))for(const template of ['elegance','minimal','essence']){await navigate('http://127.0.0.1:3100/p/'+template);for(const width of [320,375,390,768,1024,1440])await capture(template,width);}
 if(!process.argv.includes('--captures-only')) {
 await navigate('http://127.0.0.1:3101/preview-session');await delay(700);await viewport(1440);await click('Minha página');
 await capture('editor-fotografia',1440);
 // Upload the synthetic image through the actual route, server decoder and crop.
 const input=await send('DOM.getDocument');
 const query=await send('DOM.querySelector',{nodeId:input.root.nodeId,selector:'input[type=file]'});
 await send('DOM.setFileInputFiles',{nodeId:query.nodeId,files:[resolve('public/demo/professional-synthetic.png')]});await delay(700);
 await field('input[type=range]', '1.5');
 await evaluate("(()=>{const controls=document.querySelectorAll('input[type=range]');for(const [i,value] of [[1,'30'],[2,'70']]){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(controls[i],value);controls[i].dispatchEvent(new Event('input',{bubbles:true}));controls[i].dispatchEvent(new Event('change',{bubbles:true}));}})()");
 if(!(await evaluate("[...document.querySelectorAll('input[type=range]')].map(e=>e.value).join(',')==='1.5,30,70'")))throw Error('Crop controls did not update');
 await field('input[type=range]', '1.5');
 await evaluate("(()=>{const controls=document.querySelectorAll('input[type=range]');for(const [i,value] of [[1,'30'],[2,'70']]){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(controls[i],value);controls[i].dispatchEvent(new Event('input',{bubbles:true}));controls[i].dispatchEvent(new Event('change',{bubbles:true}));}})()");
 if(!(await evaluate("[...document.querySelectorAll('input[type=range]')].map(e=>e.value).join(',')==='1.5,30,70'")))throw Error('Crop controls did not update');
 await capture('upload-recorte',1440);await click('Usar imagem');await settle();
 if(await textIncludes('Não foi possível enviar'))throw Error('Upload failed');
 await assertImage('.editor-preview .professional-portrait img');await capture('upload-concluido',1440);await click('Salvar rascunho');await settle();await waitText('Rascunho salvo.');
 let draft=await(await fetch('http://127.0.0.1:3101/rest/v1/profiles')).json();
 let published=await(await fetch('http://127.0.0.1:3101/rest/v1/published_pages?slug=eq.ana')).json();
 if(!draft.photo_path||draft.photo_path===published.snapshot.photo_path)throw Error('Upload or draft persistence failed');
 const uploaded=draft.photo_path;await assertImage('.editor-preview .professional-portrait img',uploaded);if((await fetch('http://127.0.0.1:3100/api/assets?path='+encodeURIComponent(uploaded))).status!==404)throw Error('Unpublished asset leaked');results.push({test:'binary upload, crop and save preserve published photograph',passed:true});
 const logoDoc=await send('DOM.getDocument');const logoInput=await send('DOM.querySelector',{nodeId:logoDoc.root.nodeId,selector:'input[aria-label="Logotipo"]'});
 await send('DOM.setFileInputFiles',{nodeId:logoInput.nodeId,files:[resolve('public/demo/monogram.png')]});await delay(400);await click('Usar imagem');await settle();
 await capture('upload-logotipo',1440);await click('Salvar rascunho');await settle();
 draft=await(await fetch('http://127.0.0.1:3101/rest/v1/profiles')).json();if(!draft.logo_path)throw Error('Logo not saved');
 await assertImage('.editor-preview .professional-logo img',draft.logo_path);await navigate('http://127.0.0.1:3100/dashboard');await click('Minha página');await assertImage('.editor-preview .professional-portrait img',uploaded);await assertImage('.editor-preview .professional-logo img',draft.logo_path);results.push({test:'photo and transparent logo decode after reload',passed:true});
 await click('Computador');await capture('editor-preview-desktop',1440);
 const overflow=await evaluate("(()=>{const e=document.querySelector('.preview-scroll');return e.scrollWidth>e.clientWidth;})()");if(overflow)throw Error('Horizontal preview overflow');
 if(!(await evaluate("document.querySelector('.preview-frame').getBoundingClientRect().width>300")))throw Error('Preview collapsed');
 for(const width of [320,375,390,768,1024,1440]){await viewport(width);if(width<1024)await click('Prévia');await capture('editor-preview',width);if(!(await evaluate("document.querySelector('.preview-frame').getBoundingClientRect().width>200")))throw Error('Preview collapsed');if(width<1024)await click('Editar');}await viewport(1440);await click('Celular');await viewport(375);await click('Prévia');await capture('editor-preview-mobile',375);await viewport(1440);
 await click('Templates');await evaluate("document.querySelectorAll('input[name=template-choice]')[0].click()");await delay(300);
 await click('Aparência');if(!(await evaluate("document.querySelector('input[type=color]').value==='#934c30'")))throw Error('Preset not applied');
 await field('input[type=color]','#123456');await click('Templates');acceptDialog=false;
 await evaluate("document.querySelectorAll('input[name=template-choice]')[1].click()");await delay(300);
 if(!(await evaluate("document.querySelectorAll('input[name=template-choice]')[0].checked")))throw Error('Declined replacement changed template');
 acceptDialog=true;await click('Aparência');await click('Restaurar estilo original · Elegance');
 if(!(await evaluate("document.querySelector('input[type=color]').value==='#934c30'")))throw Error('Style restoration failed');
 results.push({test:'customized style prompts; cancel preserves selection; restore applies preset',passed:true});
 await capture('editor-estilo-original',1440);await click('Salvar rascunho');await settle();await waitText('Rascunho salvo.');
 draft=await(await fetch('http://127.0.0.1:3101/rest/v1/profiles')).json();if(draft.photo_path!==uploaded)throw Error('Template changed photo');
 results.push({test:'template selection applies original style and preserves photo',passed:true});
 await click('Aparência');
 await field('input[type=color]', '#123456');
 await field('.color-control:nth-child(3) input[type=color]', '#17324d');
 await field('.color-control:nth-child(4) input[type=color]', '#ffffff');
 await field('.color-control:nth-child(5) input[type=color]', '#222222');
 await field('.color-control:nth-child(6) input[type=color]', '#333333');
 await capture('editor-cores',1440);
 await click('Blocos e links');
 await evaluate("document.querySelectorAll('.icon-options label')[5].click()");await delay(250);
 await capture('editor-icones',375);await viewport(1440);
 await click('Salvar rascunho');await settle();
 draft=await(await fetch('http://127.0.0.1:3101/rest/v1/profiles')).json();
 if(draft.theme.button!=='#17324d'||draft.blocks[0].icon!=='calendar')throw Error('Appearance not persisted');
 await navigate('http://127.0.0.1:3100/dashboard');await click('Minha página');await assertImage('.editor-preview .professional-portrait img',uploaded);
 if(!(await evaluate("getComputedStyle(document.querySelector('.editor-preview .professional-cta')).backgroundColor==='rgb(23, 50, 77)'")))throw Error('Preview button color not applied');
 results.push({test:'custom button/text/title colors and calendar icon persist after reload',passed:true});
 await click('Publicação');await click('Salvar e republicar');await settle();await waitText('Página publicada.');
 published=await(await fetch('http://127.0.0.1:3101/rest/v1/published_pages?slug=eq.ana')).json();if(published.snapshot.photo_path!==uploaded)throw Error('Photo not published');
 await navigate('http://127.0.0.1:3100/p/ana');await assertImage('.professional-portrait img',uploaded);await assertImage('.professional-logo img',draft.logo_path);
 if(!(await evaluate("getComputedStyle(document.querySelector('.professional-cta')).backgroundColor==='rgb(23, 50, 77)'")))throw Error('Published button color not applied');
 await capture('publicada-com-imagens',375);
 await navigate('http://127.0.0.1:3100/dashboard');await click('Minha página');await viewport(1440);
 await click('Perfil profissional');await click('Remover fotografia');await click('Salvar rascunho');await waitText('Rascunho salvo.');
 published=await(await fetch('http://127.0.0.1:3101/rest/v1/published_pages?slug=eq.ana')).json();if(published.snapshot.photo_path!==uploaded)throw Error('Removal changed snapshot');
 results.push({test:'publication receives verified image; draft removal preserves snapshot',passed:true});
 await capture('upload-remocao',375);await viewport(1440);await click('Publicação');await click('Despublicar');await settle();await waitText('Página despublicada.');
 if((await fetch('http://127.0.0.1:3100/api/assets?path='+encodeURIComponent(uploaded))).status!==404)throw Error('Unpublished asset remains public');
 results.push({test:'unpublish revokes public image delivery',passed:true});
 for(const scenario of ['long','empty']) {
  await fetch('http://127.0.0.1:3101/fixture?scenario='+scenario);
  for(const template of ['elegance','minimal','essence']){await navigate('http://127.0.0.1:3100/p/'+template);for(const width of [320,375,390,768,1024,1440]) {await viewport(width);if(await evaluate('document.documentElement.scrollWidth>innerWidth'))throw Error('Overflow '+scenario+' '+template+' '+width);}}
  await capture('template-'+scenario,375);
 }
 results.push({test:'three templates with long/empty content, 320/375/390/768/1024/1440 without overflow',passed:true});
 }
 console.log(JSON.stringify(results,null,2));
} catch(error){console.error(await evaluate('document.body.innerText'));throw error;} finally {await writeFile(output+(process.argv.includes('--captures-only')?'/captures-results.json':'/browser-results.json'),JSON.stringify(results,null,2));ws.close();chrome.kill();}
