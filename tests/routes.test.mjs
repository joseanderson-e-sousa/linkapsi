import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { once } from 'node:events';

for (const mode of ['legacy', 'snapshots', 'alpha']) test(`routes with local Supabase stub: ${mode}`, { timeout: 120000 }, async () => {
  const fixture = { professional_name: 'Ana Fixture', crp: '00/123', bio: 'Bio de teste',
    photo_url: null, areas_of_practice: ['Clínica'], audience: [], service_modes: ['Online'], city: null,
    instagram_url: null, whatsapp: '5511999999999', primary_cta_label: 'Agendar', primary_cta_url: 'https://example.com' };
  const requests = [];
  const theme = { primary:'#6B4A35', background:'#FCFAF7', font:'sans', cards:'rounded' };
  const user = {id:'11111111-1111-4111-8111-111111111111',aud:'authenticated',role:'authenticated',email:'alpha@example.test',app_metadata:{},user_metadata:{},created_at:'2026-12-07T00:00:00Z'};
  const stub = createServer((req,res) => {
    requests.push(req.url);
    const url = new URL(req.url,'http://localhost');
    res.setHeader('Content-Type','application/json');
    if (url.pathname === '/rest/v1/published_pages') {
      res.end(JSON.stringify(url.searchParams.has('profile_id') ? {slug:'ana'} : url.searchParams.get('slug') === 'eq.ana' ? { snapshot: { version: 1, content: fixture, photo_path: null,template:'minimal',theme,blocks:[] } } : null));
    } else if (url.pathname === '/rest/v1/profiles') {
      res.end(JSON.stringify(url.searchParams.has('user_id') ? {...fixture,id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',slug:'ana',is_published:false,template:'essence',theme,positioning:'Acolhimento',approach:'Teste',editor_revision:1} : url.searchParams.get('slug') === 'eq.ana' ? fixture : null));
    } else if (url.pathname === '/rest/v1/links') {
      res.end('[]');
    } else if (url.pathname === '/auth/v1/user') {
      res.end(JSON.stringify(user));
    } else { res.statusCode = 401; res.end(JSON.stringify({ message:'No test session' })); }
  });
  stub.listen(0,'127.0.0.1'); await once(stub,'listening');
  const portProbe = createServer(); portProbe.listen(0,'127.0.0.1'); await once(portProbe,'listening');
  const port = portProbe.address().port;
  await new Promise(resolve => portProbe.close(resolve));
  // dev recompiles with these local env values; production NEXT_PUBLIC_* values
  // are embedded at build time and cannot safely be replaced by next start env.
  const child = spawn(process.execPath, ['node_modules/next/dist/bin/next','dev','--hostname','127.0.0.1','--port',String(port)], {
    env: { ...process.env, LINKAPSI_PUBLICATION_MODE: mode === 'legacy' ? 'legacy' : 'snapshots', LINKAPSI_ALPHA_EDITOR: mode === 'alpha' ? 'true' : 'false', LINKAPSI_MUTATIONS_PAUSED: 'false',
      // This suite tests the disabled upload gate. Never inherit real local secrets/gates.
      LINKAPSI_VERIFIED_UPLOADS: 'false', LINKAPSI_ASSET_WRITER_TOKEN: '', LINKAPSI_EXTENDED_APPEARANCE: 'false', LINKAPSI_SITE_URL: `http://127.0.0.1:${port}`,
      NEXT_PUBLIC_SUPABASE_URL:`http://127.0.0.1:${stub.address().port}`,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY:'local-test-publishable-key', NEXT_TELEMETRY_DISABLED:'1' },
    stdio:['ignore','pipe','pipe'], windowsHide:true,
  });
  let output = '';
  child.stdout.on('data',data => { output += data; }); child.stderr.on('data',data => { output += data; });
  const base = `http://127.0.0.1:${port}`;
  try {
    let ready = false;
    for (let attempt=0; attempt<100; attempt++) {
      if (child.exitCode !== null) throw new Error(`Server exited: ${output}`);
      try { ready = (await fetch(base)).ok; } catch {}
      if (ready) break;
      await new Promise(resolve => setTimeout(resolve,200));
    }
    assert.ok(ready,'Development server did not start');
    for (const path of ['/','/login','/cadastro','/recuperar-senha']) assert.equal((await fetch(base+path)).status,200,path);
    const dashboard = await fetch(base+'/dashboard',{redirect:'manual'});
    assert.equal(dashboard.status,307); assert.equal(new URL(dashboard.headers.get('location'),base).pathname,'/login');
    const reset = await fetch(base+'/redefinir-senha',{redirect:'manual'});
    assert.equal(reset.status,307);
    assert.match(reset.headers.get('location'),/recuperar-senha/);
    assert.equal((await fetch(base+'/api/assets?path=invalid')).status,404);
    const upload = await fetch(base+'/api/assets?kind=photo',{method:'POST',headers:{Origin:'https://attacker.invalid'},body:'bad'});
    assert.equal(upload.status, 503);
    const callback = await fetch(base+'/auth/callback',{redirect:'manual'});
    assert.equal(callback.status,307); assert.match(callback.headers.get('location'),/login\?error=confirmation/);
    assert.equal(callback.headers.get('referrer-policy'),'no-referrer');
    assert.equal((await fetch(base+'/p/INVALID_slug')).status,404);
    assert.equal((await fetch(base+'/p/nonexistent')).status,404);
    const published = await fetch(base+'/p/ana');
    assert.equal(published.status,200);
    const html = await published.text();
    assert.match(html,/Ana Fixture/); assert.match(html,/Agendar/);
    assert.match(html, /<title>Ana Fixture<\/title>/);
    assert.doesNotMatch(html, /Criado com|Crie seu Linkapsi gratuitamente|Ana Fixture \| Linkapsi/);
    assert.doesNotMatch(html, /href="\/brand\/icons\//);
    if (mode === 'legacy') {
      assert.ok(requests.some(path => path.startsWith('/rest/v1/profiles?') && path.includes('is_published=eq.true')));
      assert.ok(requests.every(path => !path.includes('published_pages')), 'Disabled integration never queries new table');
    } else {
      assert.ok(requests.some(path => path.startsWith('/rest/v1/published_pages?')));
      assert.ok(requests.every(path => !path.startsWith('/rest/v1/profiles?')), 'Missing snapshots never fall back to drafts');
    }
    if (mode === 'alpha') {
      const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
      const expires = Math.floor(Date.now()/1000)+3600;
      const token = `${encode({alg:'HS256',typ:'JWT'})}.${encode({sub:user.id,exp:expires,role:'authenticated'})}.local-test-signature`;
      const session = {access_token:token,refresh_token:'local-test',expires_at:expires,expires_in:3600,token_type:'bearer',user};
      const response = await fetch(base+'/dashboard',{headers:{Cookie:`sb-127-auth-token=base64-${encode(session)}`}});
      assert.equal(response.status,200);
      const dashboardHtml = await response.text();
      assert.match(dashboardHtml,/Prévia do rascunho/);assert.match(dashboardHtml,/Editar página/);assert.match(dashboardHtml,/Copiar link público/);
      assert.match(dashboardHtml,/professional-essence/);assert.match(dashboardHtml,/Configurações/);
      assert.ok(requests.some(path=>path.startsWith('/rest/v1/links?')));
    }
  } finally {
    child.kill();
    if (child.exitCode === null) await once(child,'exit');
    await new Promise(resolve => stub.close(resolve));
  }
});
