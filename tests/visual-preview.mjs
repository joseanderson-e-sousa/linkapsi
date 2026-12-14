// Local-only fixture: in-memory state, no real Supabase, credentials or email.
// node tests/visual-preview.mjs [legacy|snapshots|alpha]
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
const mode = process.argv[2] ?? 'alpha';
if (!['legacy','snapshots','alpha'].includes(mode)) throw new Error('Invalid mode');
const user = { id:'11111111-1111-4111-8111-111111111111',aud:'authenticated',role:'authenticated',email:'visual@example.invalid',app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z' };
const presets = {minimal:{primary:'#68264F',background:'#FCF7F9',font:'serif',cards:'rounded'},elegance:{primary:'#934C30',background:'#FAEEDF',font:'serif',cards:'rounded'},essence:{primary:'#8A4C32',background:'#F7EEDD',font:'serif',cards:'rounded'}};
const initial = {id:'22222222-2222-4222-8222-222222222222',slug:'ana',professional_name:'Ana Exemplo',crp:'00/00000',bio:'Perfil fictício para verificar a interface. Nenhum dado de profissional ou paciente real.\n\nEste texto demonstra a apresentação do trabalho e a organização do conteúdo.',service_modes:['Online'],areas_of_practice:['Área de demonstração'],audience:['Público de demonstração'],city:'Cidade de exemplo',whatsapp:'',instagram_url:'',primary_cta_label:'Contato de demonstração',primary_cta_url:'https://example.invalid',photo_url:null,is_published:true,template:'minimal',theme:presets.minimal,positioning:'Um espaço para apresentar seu trabalho.',approach:'Texto de demonstração da abordagem.',editor_revision:1};
const baseBlocks = [{id:'33333333-3333-4333-8333-333333333333',title:'Conheça meu trabalho',description:'Informações sobre minha atuação.',url:'https://example.invalid/trabalho',icon:'link',is_active:true},{id:'44444444-4444-4444-8444-444444444444',title:'Atendimento online',description:'Conheça as modalidades de atendimento.',url:'https://example.invalid/online',icon:'link',is_active:true},{id:'55555555-5555-4555-8555-555555555555',title:'Instagram',description:'',url:'https://example.invalid/instagram',icon:'instagram',is_active:true}];
const demoPath=`${user.id}/photo/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp`;
const objects=new Map();
const sharp=(await import('sharp')).default;
objects.set(demoPath,await sharp(await readFile('public/demo/professional-synthetic.png')).webp().toBuffer());
initial.photo_path=demoPath;initial.logo_path=`${user.id}/logo/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb.webp`;
objects.set(initial.logo_path,await sharp(await readFile('public/demo/monogram.png')).webp().toBuffer());
let profile = structuredClone(initial), blocks=structuredClone(baseBlocks), published;
const makeSnapshot = (template=profile.template) => ({version:1,content:{...profile},template,theme:profile.theme,blocks:blocks.filter(b=>b.is_active),assets:[],photo_path:profile.photo_path,logo_path:profile.logo_path,positioning:profile.positioning,approach:profile.approach});
published = {slug:'ana',snapshot:makeSnapshot()};
const encode = x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const expires=Math.floor(Date.now()/1000)+86400;
const session={access_token:`${encode({alg:'HS256',typ:'JWT'})}.${encode({sub:user.id,exp:expires})}.local-fixture`,refresh_token:'local-fixture',token_type:'bearer',expires_in:86400,expires_at:expires,user};
const stub=createServer(async(req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1:3101');
 if(url.pathname==='/preview-session'){res.writeHead(302,{'Set-Cookie':`sb-127-auth-token=base64-${encode(session)}; Path=/; HttpOnly; SameSite=Lax`,Location:'http://127.0.0.1:3100/dashboard'});return res.end();}
 res.setHeader('Content-Type','application/json');
 if(url.pathname.startsWith('/storage/v1/object/')){
  const path=decodeURIComponent(url.pathname.replace(/^\/storage\/v1\/object\/(authenticated\/|public\/)?page-assets\//,''));
  if(req.method==='POST'){let chunks=[];for await(const c of req)chunks.push(c);if(objects.has(path)){res.statusCode=409;return res.end('{}');}objects.set(path,Buffer.concat(chunks));return res.end(JSON.stringify({Key:'page-assets/'+path}));}
  const auth=req.headers.authorization ?? '';
  let reader;try{reader=JSON.parse(Buffer.from(auth.split('.')[1],'base64url').toString()).sub;}catch{}
  if(reader!==user.id && (!published || ![published.snapshot.photo_path,published.snapshot.logo_path].includes(path))){res.statusCode=403;return res.end('{}');}
  const bytes=objects.get(path);if(!bytes){res.statusCode=404;return res.end('{}');}res.setHeader('Content-Type','image/webp');return res.end(bytes);
 }
 if(url.pathname==='/rest/v1/rpc/attest_page_asset')return res.end('null');
 if(url.pathname==='/fixture'){
  profile=structuredClone(initial);blocks=structuredClone(baseBlocks);const scenario=url.searchParams.get('scenario');
  if(presets[scenario]){profile.template=scenario;profile.theme=presets[scenario];}
  if(scenario==='long'){profile.professional_name='Nome profissional muito extenso para verificar quebra de linha e leitura confortável';profile.bio='Texto longo de demonstração. '.repeat(90);blocks=Array.from({length:20},(_,i)=>({...baseBlocks[0],id:`${i+1}`.padStart(8,'0')+'-3333-4333-8333-333333333333',title:'Título de bloco longo para testar a apresentação e a quebra de linha '+i}));}
  if(scenario==='empty'){profile.photo_path=null;profile.logo_path=null;profile.bio='';profile.positioning='';profile.approach='';profile.service_modes=[];profile.areas_of_practice=[];profile.audience=[];profile.city='';profile.primary_cta_url='';blocks=[];}
  published={slug:profile.slug,snapshot:makeSnapshot()};if(scenario==='new'){profile=null;blocks=[];published=null;}
  return res.end(JSON.stringify({ok:true}));
 }
 if(url.pathname==='/auth/v1/user'){
  if(req.method==='PUT'){return res.end(JSON.stringify(user));}
  return res.end(JSON.stringify(user));
 }
 if(url.pathname==='/auth/v1/recover')return res.end('{}');
 if(url.pathname==='/auth/v1/signup')return res.end(JSON.stringify({user,session:null}));
 if(url.pathname==='/auth/v1/token'){res.statusCode=400;return res.end(JSON.stringify({message:'Invalid login credentials',error_code:'invalid_credentials'}));}
 if(url.pathname==='/auth/v1/logout')return res.end('{}');
 if(url.pathname==='/rest/v1/profiles')return res.end(JSON.stringify(profile));
 if(url.pathname==='/rest/v1/links')return res.end(JSON.stringify(blocks));
 if(url.pathname==='/rest/v1/published_pages'){
  const slug=url.searchParams.get('slug')?.replace('eq.','');
  if(slug && presets[slug])return res.end(JSON.stringify({snapshot:{...makeSnapshot(),template:slug,theme:presets[slug]}}));
  return res.end(JSON.stringify(slug ? published?.slug===slug ? {snapshot:published.snapshot} : null : published ? {slug:published.slug}:null));
 }
 if(url.pathname.startsWith('/rest/v1/rpc/')){
  let raw='';for await(const chunk of req)raw+=chunk;const body=JSON.parse(raw||'{}');
  if(url.pathname.endsWith('save_alpha_draft')){
   if(body.expected_revision!==(profile?.editor_revision??0)){res.statusCode=409;return res.end(JSON.stringify({code:'40001'}));}
   profile={...initial,...profile,...body.payload.values,...body.payload,editor_revision:(profile?.editor_revision??0)+1};blocks=body.payload.blocks;return res.end(JSON.stringify(profile.editor_revision));
  }
  if(url.pathname.endsWith('publish_alpha_page')){published={slug:profile.slug,snapshot:makeSnapshot()};return res.end('null');}
  if(url.pathname.endsWith('unpublish_page')){published=null;return res.end('null');}
 }
 res.statusCode=400;res.end(JSON.stringify({message:'Unknown local fixture operation'}));
});
stub.listen(3101,'127.0.0.1');
const child=spawn(process.execPath,['node_modules/next/dist/bin/next','dev','--hostname','127.0.0.1','--port','3100'],{env:{...process.env,NEXT_PUBLIC_SUPABASE_URL:'http://127.0.0.1:3101',NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'local-visual-fixture',LINKAPSI_SITE_URL:'http://127.0.0.1:3100',LINKAPSI_PUBLICATION_MODE:mode==='legacy'?'legacy':'snapshots',LINKAPSI_ALPHA_EDITOR:mode==='alpha'?'true':'false',LINKAPSI_EXTENDED_APPEARANCE:'true',LINKAPSI_VERIFIED_UPLOADS:'true',LINKAPSI_ASSET_WRITER_TOKEN:`${encode({alg:'HS256'})}.${encode({role:'linkapsi_asset_writer',exp:expires})}.local-fixture`,LINKAPSI_MUTATIONS_PAUSED:'false',NEXT_TELEMETRY_DISABLED:'1'},stdio:'inherit',windowsHide:true});
function stop(){child.kill();stub.close();}process.on('SIGINT',stop);process.on('SIGTERM',stop);child.on('exit',()=>stub.close());
console.log(`Local fixture (${mode}): http://127.0.0.1:3100 | session http://127.0.0.1:3101/preview-session`);
