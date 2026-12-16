// Browser QA with installed Chrome and the local fixture only. No dependencies.
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { once } from 'node:events';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const WebSocket=require('next/dist/compiled/ws');
const delay = ms=>new Promise(r=>setTimeout(r,ms));
const output=resolve('docs/qa/experience-v4');await mkdir(output,{recursive:true});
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
const readDraft=async()=> (await fetch('http://127.0.0.1:3101/rest/v1/profiles')).json();
const readPublished=async()=> (await fetch('http://127.0.0.1:3101/rest/v1/published_pages?slug=eq.ana')).json();
const ensure=(value,message)=>{if(!value)throw Error(message);};
// Compare DOM semantics, ignoring SSR comments and CSS serialization whitespace.
async function pageSignature(selector) {
 return evaluate(`(()=>{const visit=e=>e.nodeType===3?e.textContent:e.nodeType===1?{tag:e.tagName,attrs:[...e.attributes].filter(a=>a.name!=='style').map(a=>[a.name,a.value.replaceAll('draft=true&','')]).sort(),style:[...e.style].sort().map(k=>[k,e.style.getPropertyValue(k).trim()]),children:[...e.childNodes].filter(n=>n.nodeType!==8).map(visit)}:null;return JSON.stringify(visit(document.querySelector(${JSON.stringify(selector)})));})()`);
}
try {
 if(process.argv.includes('--onboarding-only'))results.push(...JSON.parse(await readFile(`${output}/browser-results.json`,'utf8')).filter(r=>r.name!=='onboarding-templates' && !r.test?.startsWith('onboarding') && !r.test?.startsWith('new selection')));
 else {
 if(process.argv.includes('--functional-only'))results.push(...JSON.parse(await readFile(`${output}/browser-results.json`,'utf8')).filter(r=>['elegance','minimal','essence'].includes(r.name) || r.test?.startsWith('three templates:')));
 else {
 for(const template of ['elegance','minimal','essence']) {
  await fetch('http://127.0.0.1:3101/fixture?scenario='+template);
  await navigate('http://127.0.0.1:3100/p/ana');
  await assertImage('.professional-portrait img');await assertImage('.professional-logo img');
  for(const width of [320,390,1440])await capture(template,width);
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
  ensure(await evaluate("document.activeElement.matches('.professional-links a') && getComputedStyle(document.activeElement).outlineStyle!=='none'"),'Link focus missing');
 }
 for(const scenario of ['long','empty']) {
  await fetch('http://127.0.0.1:3101/fixture?scenario='+scenario);
  for(const template of ['elegance','minimal','essence']) {
   await navigate('http://127.0.0.1:3100/p/'+template);
   for(const width of [320,390,1440]) {
    await viewport(width);
    ensure(await evaluate('document.documentElement.scrollWidth<=innerWidth'),'Overflow '+scenario+template+width);
   }
  }
 }
 results.push({test:'three templates: long content/20 blocks and missing photo/logo/links, 320/390/1440; keyboard focus',passed:true});
 }
 await fetch('http://127.0.0.1:3101/fixture?scenario=minimal');
 const original=await readDraft(), published=await readPublished();
 await navigate('http://127.0.0.1:3101/preview-session');await viewport(1440);await click('Minha página');
 await click('Aparência');await field('input[type=color]','#123456');
 await click('Perfil profissional');await field('#editor-professional_name','Nome editado V4');
 for(const [index,template] of ['elegance','minimal','essence'].entries()) {
  await click('Templates');await evaluate(`document.querySelectorAll('input[name=template-choice]')[${index}].click()`);await delay(200);
  await click('Salvar rascunho');await settle();await waitText('Rascunho salvo.');
  const draft=await readDraft();
  ensure(draft.template===template && draft.theme.primary==='#123456','Template/color not preserved');
  ensure(draft.photo_path===original.photo_path && draft.logo_path===original.logo_path,'Assets changed');
  ensure(draft.professional_name==='Nome editado V4','Text lost');
  ensure(JSON.stringify(await readPublished())===JSON.stringify(published),'Draft leaked into published snapshot');
  await assertImage('.editor-preview .professional-portrait img');await assertImage('.editor-preview .professional-logo img');
 }
 await click('Computador');await capture('editor-preview',1440);
 const preview=await pageSignature('.editor-preview .professional-page');
 await click('Publicação');await click('Salvar e republicar');await settle();await waitText('Página publicada.');
 await navigate('http://127.0.0.1:3100/p/ana');await assertImage('.professional-portrait img');await assertImage('.professional-logo img');
 const publicPage=await pageSignature('.professional-page');
 if(preview!==publicPage)await writeFile('tmp/v4-dom-difference.json',JSON.stringify({preview:JSON.parse(preview),publicPage:JSON.parse(publicPage)},null,2));
 ensure(preview===publicPage,'Preview/public DOM differ');
 results.push({test:'template switches preserve custom color, text, photo/logo, links; draft leaves snapshot untouched; republished DOM matches preview',passed:true});
 }
 await fetch('http://127.0.0.1:3101/fixture?scenario=new');
 if(process.argv.includes('--onboarding-only'))await navigate('http://127.0.0.1:3101/preview-session');
 else await navigate('http://127.0.0.1:3100/dashboard');
 await click('Criar minha página');
 ensure(await evaluate("document.querySelectorAll('.template-thumbnail .professional-page').length===3"),'Onboarding thumbnails missing');
 await capture('onboarding-templates',390);
 await evaluate("document.querySelectorAll('input[name=template-choice]')[2].click()");await delay(200);
 ensure(await evaluate("document.querySelector('.editor-preview .professional-page').style.getPropertyValue('--page-primary')==='#485322'"),'New selection did not apply V4 preset');
 await click('Continuar');await field('#editor-professional_name','Novo exemplo');await field('#editor-crp','00/00000');await field('#editor-bio','Perfil de teste local.');await field('#editor-service_modes','Online');
 await click('Continuar');await field('#editor-slug','novo-exemplo');await field('#editor-primary_cta_label','Contato');await field('#editor-primary_cta_url','https://example.invalid');await click('Continuar');
 await click('Salvar rascunho');await settle();await waitText('Rascunho salvo.');await viewport(1440);await click('Continuar no editor');await click('Templates');
 await evaluate("document.querySelectorAll('input[name=template-choice]')[0].click()");await delay(200);
 ensure(await evaluate("document.querySelector('.editor-preview .professional-page').style.getPropertyValue('--page-primary')==='#485322'"),'Saved onboarding theme was replaced');
 results.push({test:'onboarding selection uses three shared V4 renderers',passed:true});
 results.push({test:'new selection applies preset; after first save switching preserves that saved theme',passed:true});
 console.log(JSON.stringify(results,null,2));
} finally {
 await writeFile(`${output}/browser-results.json`,JSON.stringify(results,null,2));ws.close();chrome.kill();
}
