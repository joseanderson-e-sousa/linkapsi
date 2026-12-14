// Browser QA with installed Chrome and the local fixture only. No dependencies.
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { once } from 'node:events';
import { createRequire } from 'node:module';
const require=createRequire(import.meta.url);
const WebSocket=require('next/dist/compiled/ws');
const delay = ms=>new Promise(r=>setTimeout(r,ms));
const output=resolve((process.argv.includes('--functional-only') || process.argv.includes('--layout-only'))?'docs/qa/rc1/regression':'docs/qa/product-experience');await mkdir(output,{recursive:true});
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
async function capture(name,width){await viewport(width);await delay(250);if(await textIncludes('An unexpected Turbopack error'))throw Error('Turbopack failure');await evaluate(`document.querySelectorAll('nextjs-portal').forEach(e=>e.style.display='none')`);const metrics=await evaluate(`({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,unlabeled:[...document.querySelectorAll('input:not([type=hidden]),textarea,select')].filter(e=>e.getClientRects().length&&!e.labels?.length&&!e.getAttribute('aria-label')).length})`);results.push({name,width,...metrics});if(metrics.scrollWidth>width)console.log('OVERFLOW',name,width,metrics.scrollWidth);if(process.argv.includes('--functional-only'))return;const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width,height:Math.min(metrics.height,18000),scale:1}});await writeFile(`${output}/${name}-${width}.png`,Buffer.from(shot.data,'base64'));}
async function textIncludes(text){return evaluate(`document.body.innerText.includes(${JSON.stringify(text)})`);}
async function waitText(text){for(let i=0;i<80;i++){if(await textIncludes(text))return;await delay(150);}throw new Error('Missing result: '+text);}
await send('Page.enable');await send('Runtime.enable');
try {
 if(process.argv.includes('--layout-only')) {
 await navigate('http://127.0.0.1:3100/');await viewport(1440);await evaluate(`document.body.style.zoom='2'`);await capture('landing-zoom-200',1440);
 console.log(await evaluate(`JSON.stringify([...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>innerWidth && e.getBoundingClientRect().width>0).map(e=>({tag:e.tagName,cls:e.className,right:e.getBoundingClientRect().right,width:e.getBoundingClientRect().width})).slice(0,25))`));
 } else {
 const widths=[320,375,390,768,1024,1440];
 await fetch('http://127.0.0.1:3101/fixture?scenario=minimal');
 for(const template of ['elegance','minimal','essence']){await navigate(`http://127.0.0.1:3100/p/${template}`);for(const width of widths)await capture(template,width);}
 for(const [path,name] of [['/','landing'],['/login','login'],['/cadastro','cadastro'],['/recuperar-senha','recuperacao']]){await navigate('http://127.0.0.1:3100'+path);for(const width of widths)await capture(name,width);}
 await navigate('http://127.0.0.1:3101/preview-session');await delay(500);for(const width of widths)await capture('dashboard',width);
 await click('Configurações');for(const width of widths)await capture('conta',width);
 await click('Minha página');for(const width of widths)await capture('editor-perfil',width);
 await click('Aparência');for(const width of widths)await capture('editor-aparencia',width);
 await click('Templates');for(const width of [375,1440])await capture('editor-templates',width);
 await click('Blocos e links');for(const width of [375,1440])await capture('editor-blocos',width);
 await evaluate(`document.querySelector('button[aria-label="Descer bloco 1"]').click()`);await delay(200);
 if(!(await evaluate(`document.querySelector('.block-editor input').value==='Atendimento online'`)))throw Error('Reorder failed');
 await evaluate(`document.querySelector('button[aria-label="Subir bloco 2"]').click()`);results.push({test:'reorder blocks with accessible buttons',passed:true});
 await click('Publicação');for(const width of [375,1440])await capture('editor-publicacao',width);
 await viewport(375);await click('Prévia');await capture('editor-previa-mobile',375);
 await viewport(1440);await click('Computador');await capture('editor-previa-desktop',1440);
 // Exercise real client state and Next server actions against an in-memory stub.
 await click('Perfil profissional');await field('#editor-professional_name','Ana Edição');await click('Salvar rascunho');await waitText('Rascunho salvo.');
 let published=await(await fetch('http://127.0.0.1:3101/rest/v1/published_pages?slug=eq.ana')).json();
 if(published.snapshot.content.professional_name!=='Ana Exemplo')throw Error('Draft leaked into snapshot');results.push({test:'save preserves published snapshot',passed:true});
 await click('Blocos e links');await click('Adicionar bloco');await capture('editor-bloco-novo',375);
 await viewport(1440);await evaluate(`(()=>{const buttons=[...document.querySelectorAll('button')].filter(e=>e.textContent==='Remover');buttons.at(-1).click();})()`);await delay(300);
 await click('Publicação');await click('Salvar e republicar');await waitText('Página publicada.');
 published=await(await fetch('http://127.0.0.1:3101/rest/v1/published_pages?slug=eq.ana')).json();if(published.snapshot.content.professional_name!=='Ana Edição')throw Error('Publish did not apply saved revision');results.push({test:'publish updates snapshot',passed:true});
 await click('Despublicar');await waitText('Página despublicada.');if((await fetch('http://127.0.0.1:3100/p/ana')).status!==404)throw Error('Unpublished page still public');results.push({test:'unpublish returns public 404',passed:true});
 await navigate('http://127.0.0.1:3100/redefinir-senha');for(const width of [375,1440])await capture('redefinicao',width);
 await field('#new-password','local-example-password');await field('#confirm-password','different-password');await click('Salvar nova senha');await waitText('senhas');await capture('redefinicao-erro',375);
 await field('#new-password','local-example-password');await field('#confirm-password','local-example-password');await click('Salvar nova senha');await waitText('Minha página');results.push({test:'password mismatch and successful local reset',passed:true});
 await fetch('http://127.0.0.1:3101/fixture?scenario=new');await navigate('http://127.0.0.1:3100/dashboard');await capture('dashboard-vazio',1440);await click('Criar minha página');for(const width of widths)await capture('onboarding-template',width);
 await click('Continuar');await capture('onboarding-informacoes',375);await field('#editor-professional_name','Teste Onboarding');await click('Voltar');await capture('onboarding-voltar',375);await click('Continuar');if(!(await evaluate(`document.querySelector('#editor-professional_name').value==='Teste Onboarding'`)))throw Error('Wizard lost data');
 await field('#editor-crp','00/00000');await field('#editor-bio','Perfil fictício de teste.');await field('#editor-service_modes','Online');await click('Continuar');await field('#editor-slug','teste-onboarding');await field('#editor-primary_cta_label','Contato de exemplo');await field('#editor-primary_cta_url','https://example.invalid');await capture('onboarding-conteudo',375);await click('Continuar');await capture('onboarding-revisao',375);await click('Salvar rascunho');await waitText('Rascunho salvo.');if((await(await fetch('http://127.0.0.1:3101/rest/v1/published_pages?profile_id=eq.test')).json())!==null)throw Error('Onboarding auto published');results.push({test:'onboarding preserves steps and saves without auto publication',passed:true});
 await fetch('http://127.0.0.1:3101/fixture?scenario=long');await navigate('http://127.0.0.1:3100/p/ana');for(const width of [320,1440])await capture('conteudo-longo',width);
 await fetch('http://127.0.0.1:3101/fixture?scenario=empty');await navigate('http://127.0.0.1:3100/p/ana');for(const width of [320,1440])await capture('sem-blocos',width);
 await navigate('http://127.0.0.1:3100/recuperar-senha');await field('input[name=email]','visual@example.invalid');await click('Enviar recuperação');await waitText('Se houver');await capture('recuperacao-sucesso',375);results.push({test:'local recovery preserves neutral account response',passed:true});
 await navigate('http://127.0.0.1:3100/login');await field('input[name=email]','visual@example.invalid');await field('input[name=password]','invalid-password');await click('Entrar');await waitText('incorretos');await capture('login-erro',375);results.push({test:'local login error feedback',passed:true});
 await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});await navigate('http://127.0.0.1:3100/');await viewport(1440);await evaluate(`document.body.style.zoom='2'`);await capture('landing-zoom-200',1440);await evaluate(`document.body.style.zoom='1'`);
 await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
 const focus=await evaluate(`({tag:document.activeElement.tagName,outline:getComputedStyle(document.activeElement).outlineStyle})`);if(focus.tag==='BODY'||focus.outline==='none')throw Error('Keyboard focus not visible');results.push({test:'keyboard focus and reduced-motion/200% zoom layout',passed:true});
 }
 await writeFile(`${output}/${process.argv.includes('--layout-only')?'layout-results':'browser-results'}.json`,JSON.stringify(results,null,2));console.log(JSON.stringify({captures:results.filter(r=>r.name).length,overflow:results.filter(r=>r.scrollWidth>r.width),unlabeled:results.filter(r=>r.unlabeled>0),functional:results.filter(r=>r.test)},null,2));
} catch(error) { console.error(await evaluate('document.body.innerText')); await capture('qa-failure',375); throw error; }
finally {
 await writeFile(`${output}/${process.argv.includes('--layout-only')?'layout-results':'browser-results'}.json`,JSON.stringify(results,null,2));ws.close();chrome.kill(); }
