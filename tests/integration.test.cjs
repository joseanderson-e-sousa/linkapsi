/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");
function load(file, mocks) {
  const code = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
  }).outputText;
  const loaded = { exports: {} };
  new Function("require", "module", "exports", code)((id) => {
    if (id in mocks) return mocks[id];
    throw new Error("Unexpected dependency: " + id);
  }, loaded, loaded.exports);
  return loaded.exports;
}
const profileData = load("src/app/dashboard/profile-data.ts", {});
const form = (intent) => {
  const f = new FormData();
  for (const [key] of profileData.textFields) f.set(key, "");
  Object.entries({ intent, slug: "ana", professional_name: "Ana", crp: "00/123", bio: "Bio", service_modes: "Online", whatsapp: "11999999999" }).forEach(([k,v]) => f.set(k,v));
  f.set("user_id", "attacker"); f.set("is_published", "true");
  return f;
};
function setup({ user = { id: "owner" }, paused = false, rpcError = null } = {}) {
  const writes = [], calls = [];
  const client = {
    auth: { getUser: async () => ({ data: { user }, error: null }) },
    from: (table) => {
      calls.push(table);
      const q = {
        upsert: async (data) => { writes.push(data); return { error: null }; },
        select: () => q, eq: () => q,
        single: async () => ({ data: { id: "profile", photo_path: null, logo_path: null }, error: null }),
        maybeSingle: async () => ({ data: { id: 'profile' }, error: null }),
      };
      return q;
    },
    rpc: async (name, args) => { calls.push([name,args]); return { error: rpcError }; },
  };
  const actions = load("src/app/dashboard/actions.ts", {
    "next/cache": { revalidatePath: () => {} },
    "@/lib/release": { snapshotsEnabled: () => true, mutationsPaused: () => paused },
    "@/lib/server/page-assets": { normalizeDraftAssets: async () => calls.push("normalize") },
    "@/lib/supabase/server": { createClient: async () => client },
    "./profile-data": profileData,
  });
  return { ...actions, writes, calls };
}
test("snapshot action saves only owner draft, without changing publication", async () => {
  const x = setup(); const result = await x.saveProfile({},form("draft"));
  assert.ok(result.success); assert.equal(x.writes[0].user_id,"owner");
  assert.equal("is_published" in x.writes[0],false);
  assert.equal(x.writes[0].id,'profile');
  assert.deepEqual(x.calls,["profiles","profiles"]);
});
test("publish normalizes then calls owner RPC; failed RPC reports saved draft", async () => {
  const x = setup({ rpcError: { code: "22023" } });
  const result = await x.saveProfile({},form("publish"));
  assert.match(result.errors[0],/Rascunho salvo/);
  assert.deepEqual(x.calls.slice(-2),["normalize",["publish_page",{ target:"profile" }]]);
});
test("unpublish ignores edits and never saves form data", async () => {
  const x = setup(); assert.ok((await x.saveProfile({},form("unpublish"))).success);
  assert.equal(x.writes.length,0);
  assert.deepEqual(x.calls.at(-1),["unpublish_page",{target:"profile"}]);
});
test("unauthenticated and paused actions never access database", async () => {
  for (const options of [{user:null},{paused:true}]) {
    const x = setup(options); assert.ok((await x.saveProfile({},form("publish"))).errors);
    assert.deepEqual(x.calls,[]);
  }
});
test("password update rejects invalid session", async () => {
  let updated = false;
  const actions = load("src/app/auth/actions.ts", {
    "next/headers": { headers: async () => new Headers() },
    "next/navigation": { redirect: () => { throw new Error("redirect"); } },
    "next/cache": { revalidatePath: () => {} },
    "@/lib/supabase/server": { createClient: async () => ({ auth: {
      getUser: async () => ({ data: { user: null } }),
      updateUser: async () => { updated = true; return {}; },
    } }) },
  });
  const f = new FormData(); f.set("password","long-password"); f.set("confirmPassword","long-password");
  assert.match((await actions.updatePassword({},f)).error,/sessão inválida/);
  assert.equal(updated,false);
});

test("callback exchanges code and only allows fixed internal destinations", async () => {
  for (const [next, destination] of [["/redefinir-senha","/redefinir-senha"],["https://evil.test","/dashboard"],["//evil.test","/dashboard"]]) {
    let received;
    const route = load("src/app/auth/callback/route.ts", {
      "next/server": { NextResponse: { redirect: url => new Response(null,{status:307,headers:{location:String(url)}}) } },
      "@/lib/supabase/server": { createClient: async () => ({ auth: {
        exchangeCodeForSession: async code => { received = code; return { error: null }; },
      } }) },
    });
    const url = new URL("https://app.test/auth/callback"); url.searchParams.set("code","test-code"); url.searchParams.set("next",next);
    const response = await route.GET({ url: url.href, nextUrl: url });
    assert.equal(received,"test-code");
    assert.equal(response.headers.get("location"),"https://app.test"+destination);
    assert.equal(response.headers.get("cache-control"),"private, no-store");
  }
});
test("password recovery sends canonical PKCE redirect and neutral account response", async () => {
  const previous = process.env.LINKAPSI_SITE_URL;
  process.env.LINKAPSI_SITE_URL = "https://app.test";
  try {
    let received;
    const actions = load("src/app/auth/actions.ts", {
      "next/headers": {}, "next/navigation": {}, "next/cache": {},
      "@/lib/supabase/server": { createClient: async () => ({ auth: {
        resetPasswordForEmail: async (...args) => { received = args; return { error: { code:"user_not_found" } }; },
      } }) },
    });
    const f = new FormData(); f.set("email","synthetic@example.test");
    assert.ok((await actions.requestPasswordReset({},f)).success);
    assert.deepEqual(received,["synthetic@example.test",{redirectTo:"https://app.test/auth/callback?next=/redefinir-senha"}]);
  } finally {
    if (previous === undefined) delete process.env.LINKAPSI_SITE_URL;
    else process.env.LINKAPSI_SITE_URL = previous;
  }
});
test("image delivery decodes bytes and refuses corrupt published objects", async () => {
  const assets = load("src/lib/domain/assets.ts", {});
  const image = load("src/lib/domain/prepare-image.ts", { sharp: require("sharp"), "./assets": assets });
  const owner = "11111111-1111-4111-8111-111111111111";
  const path = owner+"/photo/"+owner+".png";
  let blob = new Blob(["corrupt"],{type:"image/png"});
  const route = load("src/app/api/assets/route.ts", {
    "@/lib/supabase/public": { createPublicClient: () => ({storage:{from:() => ({download:async () => ({data:blob,error:null})})}}) },
    "@/lib/supabase/server": {},
    "@/lib/release": { snapshotsEnabled:() => true, mutationsPaused:() => false },
    "@/lib/domain/assets": assets, "@/lib/domain/prepare-image": image,
    "@/lib/server/page-assets": {}, "@/lib/server/asset-writer": {},
  });
  const req = new Request("https://app.test/api/assets?path="+encodeURIComponent(path));
  assert.equal((await route.GET(req)).status,404);
  blob = new Blob([await require("sharp")({create:{width:2,height:2,channels:3,background:"red"}}).png().toBuffer()],{type:"image/png"});
  const response = await route.GET(req);
  assert.equal(response.status,200); assert.equal(response.headers.get("content-type"),"image/webp");
  assert.equal(response.headers.get("x-content-type-options"),"nosniff");
  assert.equal(response.headers.get("cache-control"),"private, no-store");
  assert.equal((await require("sharp")(Buffer.from(await response.arrayBuffer())).metadata()).format,"webp");
});


test("public URL configuration uses only a safe origin and never invents a domain", () => {
  const { publicSiteOrigin, publicPagePath } = load("src/lib/site-url.ts", {});
  assert.equal(publicSiteOrigin(""), null);
  assert.equal(publicSiteOrigin("javascript:alert(1)"), null);
  assert.equal(publicSiteOrigin("https://user:secret@example.com"), null);
  assert.equal(publicSiteOrigin("https://example.com/base?query=1"), "https://example.com");
  assert.equal(publicSiteOrigin("http://localhost:3100"), "http://localhost:3100");
  assert.equal(publicPagePath("ana"), "/p/ana");
  assert.equal(publicPagePath("<script>"), "/p/%3Cscript%3E");
});

const domainAssets = load('src/lib/domain/assets.ts', {});
const appearance = load('src/lib/domain/appearance.ts', {});
const pageDomain = load('src/lib/domain/page.ts', { '../../app/dashboard/profile-data': profileData, './assets': domainAssets, './appearance': appearance });
const editorDomain = load('src/lib/domain/editor.ts', { './page': pageDomain, './appearance': appearance, '../../app/dashboard/profile-data': profileData });
function editorSetup({ enabled=true, user={id:'owner'}, saveError=null, publishError=null } = {}) {
  const calls=[];
  const client={auth:{getUser:async()=>({data:{user}})},from:()=>({select:()=>({eq:()=>({single:async()=>({data:{id:'profile'}})})})}),
    rpc:async(name,args)=>{calls.push([name,args]); return name==='save_alpha_draft' ? {data:3,error:saveError} : {error:publishError};}};
  const actions=load('src/app/dashboard/editor-actions.ts',{
    'next/cache':{revalidatePath:()=>{}},'@/lib/supabase/server':{createClient:async()=>client},
    '@/lib/release':{alphaEditorEnabled:()=>enabled,appearanceEnabled:()=>true,mutationsPaused:()=>false},
    '@/lib/domain/editor':editorDomain,'./profile-data':profileData,
  });
  const f=new FormData();
  const values=Object.fromEntries(profileData.textFields.map(([key])=>[key,form('draft').get(key)]));
  f.set('editor',JSON.stringify({...editorDomain.editorDefaults,values}));f.set('revision','2');f.set('intent','publish');
  return {...actions,calls,f};
}
test('alpha editor saves validated draft then publishes the exact revision',async()=>{
  const x=editorSetup(); const result=await x.saveEditor({},x.f);
  assert.ok(result.success);assert.equal(result.revision,3);assert.equal(result.saved,x.f.get('editor'));
  assert.equal(x.calls[0][0],'save_alpha_draft');assert.equal('is_published' in x.calls[0][1].payload.values,false);
  assert.equal(x.calls[0][1].payload.values.whatsapp,'5511999999999');
  assert.deepEqual(x.calls[1],['publish_alpha_page',{target:'profile',expected_revision:3}]);
});
test('alpha editor preserves saved state when publish fails or unpublish ignores unsaved edits',async()=>{
  const x=editorSetup({publishError:{code:'22023'}});const failed=await x.saveEditor({},x.f);
  assert.match(failed.errors[0],/Rascunho salvo/);assert.equal(failed.revision,3);
  const y=editorSetup();y.f.set('intent','unpublish');y.f.set('editor','invalid unsaved content');
  const result=await y.saveEditor({revision:3,saved:'previous'},y.f);
  assert.equal(result.saved,'previous');assert.equal(result.revision,3);
  assert.deepEqual(y.calls,[['unpublish_page',{target:'profile'}]]);
});
test('alpha editor rejects disabled, unauthenticated, malformed and conflicting writes',async()=>{
  for(const options of [{enabled:false},{user:null}]) {const x=editorSetup(options);assert.ok((await x.saveEditor({},x.f)).errors);assert.equal(x.calls.length,0);}
  const x=editorSetup();x.f.set('editor','{}');assert.ok((await x.saveEditor({revision:2,saved:'old'},x.f)).errors);assert.equal(x.calls.length,0);
  const y=editorSetup({saveError:{code:'40001'}});const result=await y.saveEditor({revision:2,saved:'old'},y.f);
  assert.match(result.errors[0],/outra aba/);assert.equal(result.saved,'old');assert.equal(result.revision,2);assert.equal(y.calls.length,1);
});
test('upload stays disabled even for direct same-origin requests',async()=>{
  const route=load('src/app/api/assets/route.ts',{
    '@/lib/supabase/public':{},'@/lib/supabase/server':{},'@/lib/release':{uploadsEnabled:()=>false},
    '@/lib/domain/assets':{},'@/lib/domain/prepare-image':{},'@/lib/server/page-assets':{},'@/lib/server/asset-writer':{},
  });
  assert.equal((await route.POST(new Request('https://app.test/api/assets',{method:'POST',headers:{Origin:'https://app.test'},body:'bad'}))).status,503);
});

test('enabled upload authenticates, checks CSRF, bounds streaming body and never updates draft implicitly',async()=>{
  let user={id:'11111111-1111-4111-8111-111111111111'}, stored=0, configured=true;
  const route=load('src/app/api/assets/route.ts',{
    '@/lib/supabase/public':{},
    '@/lib/supabase/server':{createClient:async()=>({auth:{getUser:async()=>({data:{user}})}})},
    '@/lib/release':{uploadsEnabled:()=>true,snapshotsEnabled:()=>true,mutationsPaused:()=>false},
    '@/lib/domain/assets':domainAssets,'@/lib/domain/prepare-image':{},
    '@/lib/server/asset-writer':{createAssetWriter:()=>({}),assetWriterConfigured:()=>configured},
    '@/lib/server/page-assets':{storeImage:async()=>{stored++;return 'verified-path';}},
  });
  const request=(origin='https://app.test',body='bytes',kind='photo')=>new Request('https://app.test/api/assets?kind='+kind,{method:'POST',headers:{Origin:origin,'Content-Type':'image/png'},body});
  assert.equal((await route.POST(request('https://other.test'))).status,403);
  user=null;assert.equal((await route.POST(request())).status,401);
  user={id:'11111111-1111-4111-8111-111111111111'};
  configured=false;assert.equal((await route.POST(request())).status,503);configured=true;
  assert.equal((await route.POST(request('https://app.test','x','invalid'))).status,400);
  assert.equal((await route.POST(request('https://app.test',new Uint8Array(domainAssets.MAX_UPLOAD_BYTES+1)))).status,413);
  assert.equal(stored,0);
  const response=await route.POST(request());assert.equal(response.status,200);assert.equal(stored,1);
  assert.deepEqual(await response.json(),{path:'verified-path'});
});

test('verified storage returns a reference only after binary normalization and attestation',async()=>{
  const sharp=require('sharp');const bytes=await sharp({create:{width:10,height:10,channels:4,background:'#00000000'}}).png().toBuffer();
  const image=load('src/lib/domain/prepare-image.ts',{sharp,'./assets':domainAssets});
  const {storeImage}=load('src/lib/server/page-assets.ts',{'node:crypto':require('node:crypto'),'../domain/assets':domainAssets,'../domain/prepare-image':image});
  let attestError=null,uploaded;
  const client={storage:{from:()=>({upload:async(path,data,options)=>{uploaded={path,data,options};return {error:null};}})},rpc:async(name,args)=>{
    assert.equal(name,'attest_page_asset');assert.equal(args.asset_path,uploaded.path);assert.equal(args.digest,require('node:crypto').createHash('sha256').update(uploaded.data).digest('hex'));return {error:attestError};
  }};
  const owner='11111111-1111-4111-8111-111111111111';
  const path=await storeImage(client,owner,'logo',bytes,'image/png');assert.equal(path,uploaded.path);assert.equal(uploaded.options.upsert,false);
  assert.equal((await sharp(uploaded.data).metadata()).hasAlpha,true);
  attestError={code:'42501'};await assert.rejects(()=>storeImage(client,owner,'logo',bytes,'image/png'),/verificar/);
  assert.notEqual(uploaded.path,path);
});

test('draft image delivery refuses a foreign owner and an absent session before Storage access',async()=>{
  const owner='11111111-1111-4111-8111-111111111111';let user=null,downloads=0;
  const client={auth:{getUser:async()=>({data:{user}})},storage:{from:()=>({download:async()=>{downloads++;return {};}})}};
  const route=load('src/app/api/assets/route.ts',{
    '@/lib/supabase/public':{createPublicClient:()=>client},'@/lib/supabase/server':{createClient:async()=>client},
    '@/lib/release':{snapshotsEnabled:()=>true},'@/lib/domain/assets':domainAssets,'@/lib/domain/prepare-image':{},'@/lib/server/page-assets':{},'@/lib/server/asset-writer':{},
  });
  const req=new Request(`https://app.test/api/assets?draft=true&path=${owner}/photo/${owner}.webp`);
  assert.equal((await route.GET(req)).status,404);user={id:'22222222-2222-4222-8222-222222222222'};
  assert.equal((await route.GET(req)).status,404);assert.equal(downloads,0);
});

test('signup uses the configured canonical callback without asserting email delivery',async()=>{
  const previous=process.env.LINKAPSI_SITE_URL;process.env.LINKAPSI_SITE_URL='https://app.test';
  try {
    let args;
    const actions=load('src/app/auth/actions.ts',{'next/headers':{},'next/navigation':{},'next/cache':{},'@/lib/supabase/server':{createClient:async()=>({auth:{signUp:async input=>{args=input;return {data:{session:null},error:null};}}})}});
    const f=new FormData();f.set('email','synthetic@example.invalid');f.set('password','local-test-password');f.set('confirmPassword','local-test-password');
    const result=await actions.signup({},f);assert.ok(result.success);assert.equal(args.options.emailRedirectTo,'https://app.test/auth/callback');
  }finally{if(previous===undefined)delete process.env.LINKAPSI_SITE_URL;else process.env.LINKAPSI_SITE_URL=previous;}
});

test('writer uses the native secret key through installed SDK to Storage and RPC', async () => {
  const previous = process.env.SUPABASE_SECRET_KEY, originalFetch = global.fetch;
  const secret = 'sb_secret_synthetic';
  process.env.SUPABASE_SECRET_KEY = secret;
  const calls=[];
  global.fetch=async(url,options)=>{
    const headers=new Headers(options.headers);
    assert.equal(headers.get('apikey'),secret);
    calls.push(String(url));return new Response('{}',{status:200,headers:{'content-type':'application/json'}});
  };
  try {
    const writer=load('src/lib/server/asset-writer.ts',{'server-only':{},'@supabase/supabase-js':require('@supabase/supabase-js'),'../supabase/env':{getSupabaseEnv:()=>({url:'https://synthetic.supabase.co',publishableKey:'sb_publishable_synthetic'})}});
    const client=writer.createAssetWriter();
    await client.storage.from('page-assets').upload('synthetic.webp',new Uint8Array([1]),{upsert:false});
    await client.rpc('attest_page_asset',{});
    assert.equal(calls.length,2);assert.match(calls[0],/storage\/v1/);assert.match(calls[1],/rest\/v1\/rpc/);
    for(const bad of ['', 'service-role', 'sb_publishable_wrong']) {
      process.env.SUPABASE_SECRET_KEY=bad;assert.equal(writer.assetWriterConfigured(),false);
    }
  } finally {global.fetch=originalFetch;if(previous===undefined)delete process.env.SUPABASE_SECRET_KEY;else process.env.SUPABASE_SECRET_KEY=previous;}
});

test('offline credential diagnosis separates a wrong secret, expiry and malformed tokens',async()=>{
  const {inspectToken,verifySecret,classify}=await import('../scripts/diagnose-asset-writer.mjs');
  const encode=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
  const payload=`${encode({alg:'HS256'})}.${encode({role:'linkapsi_asset_writer',exp:100,nbf:10})}`;
  const token=payload+'.'+require('node:crypto').createHmac('sha256','synthetic-secret').update(payload).digest('base64url');
  assert.equal(verifySecret(token,'synthetic-secret'),true);assert.equal(verifySecret(token,'wrong-secret'),false);
  assert.equal(inspectToken(token,99).expired,false);assert.equal(inspectToken(token,100).expired,true);
  assert.equal(inspectToken(token,9).notBeforeValid,false);assert.equal(inspectToken('broken').structure,false);
  assert.equal(classify('signature verification failed',400),'signature');assert.equal(classify('JWT expired',401),'temporal');
  assert.equal(classify('permission denied',403),'authorization');
});
