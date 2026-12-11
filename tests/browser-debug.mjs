// Browser QA with installed Chrome and the local fixture only. No dependencies.
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { once } from 'node:events';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const WebSocket=require('next/dist/compiled/ws');
const delay = ms=>new Promise(r=>setTimeout(r,ms));
const output=resolve('docs/qa/product-experience');await mkdir(output,{recursive:true});
const profile=resolve('tmp/chrome-product-qa-'+Date.now());await mkdir(profile,{recursive:true});
const chrome=spawn(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--disable-background-networking','--no-first-run','--no-default-browser-check','--remote-debugging-port=0',`--user-data-dir=${profile}`,'about:blank'],{stdio:['ignore','ignore','pipe'],windowsHide:true});
chrome.stderr.on('data',d=>console.log(String(d)));chrome.on('exit',code=>console.log('Chrome exit',code));
let port;
for(let i=0;i<100;i++){try{port=(await readFile(profile+'/DevToolsActivePort','utf8')).split('\n')[0];break;}catch{await delay(100);}}
if(!port)throw new Error('Chrome did not start');
const targets=await(await fetch(`http://127.0.0.1:${port}/json`)).json();
const ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);await once(ws,'open'); ws.addEventListener('close',e=>console.log('CDP closed',e.code,e.reason)); ws.addEventListener('error',e=>console.log('CDP error',e.message));
let id=0;const pending=new Map();
ws.addEventListener('message',({data})=>{const m=JSON.parse(data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);if(m.error)p.reject(new Error(JSON.stringify(m.error)));else p.resolve(m.result);}if(m.method==='Page.javascriptDialogOpening')void send('Page.handleJavaScriptDialog',{accept:true});});
function send(method,params={}){return new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}));});}
async function evaluate(expression){const r=await send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error(r.exceptionDetails.text+' '+JSON.stringify(r.exceptionDetails.exception));return r.result.value;}
async function navigate(url){await send('Page.navigate',{url});for(let i=0;i<100;i++){await delay(150);if(await evaluate(`document.readyState==='complete' && location.href===${JSON.stringify(url)}`))break;}await delay(700);await evaluate('document.fonts.ready.then(()=>true)');}
async function click(text){const found=await evaluate(`(()=>{const e=[...document.querySelectorAll('button,a')].find(e=>e.getClientRects().length && e.textContent.trim()===${JSON.stringify(text)});if(!e)return false;e.click();return true;})()`);if(!found)throw new Error('Missing clickable: '+text);await delay(400);}
async function field(selector,value){await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('Missing field');const p=e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;Object.getOwnPropertyDescriptor(p,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));})()`);await delay(100);}
async function viewport(width){await send('Emulation.setDeviceMetricsOverride',{width,height:1000,deviceScaleFactor:1,mobile:false});await delay(150);}
const results=[];
async function capture(name,width){await viewport(width);await delay(250);if(await textIncludes('An unexpected Turbopack error'))throw Error('Turbopack failure');await evaluate(`document.querySelectorAll('nextjs-portal').forEach(e=>e.style.display='none')`);const metrics=await evaluate(`({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,unlabeled:[...document.querySelectorAll('input:not([type=hidden]),textarea,select')].filter(e=>e.getClientRects().length&&!e.labels?.length&&!e.getAttribute('aria-label')).length})`);results.push({name,width,...metrics});if(metrics.scrollWidth>width)console.log('OVERFLOW',name,width,metrics.scrollWidth);const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width,height:Math.min(metrics.height,18000),scale:1}});await writeFile(`${output}/${name}-${width}.png`,Buffer.from(shot.data,'base64'));}
async function textIncludes(text){return evaluate(`document.body.innerText.includes(${JSON.stringify(text)})`);}
async function waitText(text){for(let i=0;i<80;i++){if(await textIncludes(text))return;await delay(150);}throw new Error('Missing result: '+text);}
await send('Page.enable');await send('Runtime.enable');
try {
 await navigate('http://127.0.0.1:3101/preview-session');
 await navigate('http://127.0.0.1:3100/redefinir-senha');
 await field('#new-password','local-example-password');await field('#confirm-password','different-password');await click('Salvar nova senha');await waitText('senhas');
 await field('#confirm-password','local-example-password');await delay(500);console.log(await evaluate(`({values:[...document.querySelectorAll('input')].map(e=>e.value),buttons:[...document.querySelectorAll('button')].map(e=>({text:e.textContent,disabled:e.disabled}))})`));await click('Salvar nova senha');await delay(2000);console.log(await evaluate('document.body.innerText'));await capture('redefinicao-diagnostico',375);
} finally {ws.close();chrome.kill();}