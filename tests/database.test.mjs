import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('incremental schema, migration backfill, RLS, atomic publishing and Storage policies', async () => {
  const db = new PGlite();
  const owner = '11111111-1111-4111-8111-111111111111';
  const other = '22222222-2222-4222-8222-222222222222';
  const profile = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const second = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const path = `${owner}/photo/${owner}.jpg`;
  const replacement = `${owner}/photo/${other}.jpg`;
  const migration = async path => db.exec(await readFile(new URL(`../supabase/${path}`, import.meta.url), 'utf8'));
  const as = async (role, id = '') => {
    await db.exec('reset role');
    await db.query("select set_config('request.jwt.claim.sub', $1, false)", [id]);
    await db.exec(`set role ${role}`);
  };
  const count = async table => Number((await db.query(`select count(*) n from ${table}`)).rows[0].n);
  try {
    // Minimal platform stand-in: SQL/RLS is real Postgres, Auth/Storage services are not.
    await db.exec(`create role anon; create role authenticated;
      create schema auth; create table auth.users(id uuid primary key);
      create function auth.uid() returns uuid language sql stable as
        $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      grant usage on schema auth to anon, authenticated;
      grant execute on function auth.uid() to anon, authenticated;
      create schema storage;
      create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets(id),name text,unique(bucket_id,name));
      alter table storage.objects enable row level security;
      grant usage on schema storage to anon,authenticated;
      grant select,insert,update,delete on storage.objects to anon,authenticated;
      insert into auth.users values ('${owner}'),('${other}');`);
    await migration('migrations/20260929000000_initial_schema.sql');
    await db.exec(`insert into public.profiles(id,user_id,slug,professional_name,crp,bio,service_modes,whatsapp,is_published,primary_cta_url)
      values ('${profile}','${owner}','ana','Ana','00/123','Bio',array['Online'],'5511999999999',true,'https://example.com');
      insert into public.profiles(id,user_id,slug) values ('${second}','${other}','bia');`);
    const legacyRows = (await db.query('select to_jsonb(p) as row from public.profiles p order by id')).rows;
    await migration('migrations/20261128000100_alpha_expand.sql');
    assert.deepEqual((await db.query("select to_jsonb(p) - array['template','theme','photo_path','logo_path'] as row from public.profiles p order by id")).rows, legacyRows);
    await migration('diagnostics/preservation_baseline.sql');
    assert.equal(await count('public.published_pages'),1);
    assert.equal((await db.query('select snapshot from public.published_pages')).rows[0].snapshot.content.primary_cta_label, 'Entrar em contato');
    await as('anon');
    await assert.rejects(() => db.query('select * from public.published_pages'), /permission denied/);
    await as('postgres');
    await migration('migrations/20261128000200_alpha_storage.sql');
    await db.exec(`update public.profiles set bio='Latest legacy',logo_path='${other}/logo/${other}.png' where id='${profile}'`);
    await migration('diagnostics/staging_verify.sql');
    await migration('pending/20261128000300_alpha_cutover.sql');
    await migration('diagnostics/staging_verify.sql');
    await as('anon');
    assert.equal(await count('public.published_pages'),1);
    assert.deepEqual((await db.query('select snapshot from public.published_pages')).rows[0].snapshot.assets, []);
    await assert.rejects(() => db.query('select * from public.profiles'), /permission denied/);
    await assert.rejects(() => db.query('select * from public.links'), /permission denied/);
    await assert.rejects(() => db.query('select public.publish_page($1)',[profile]), /permission denied/);
    await as('authenticated',other);
    assert.equal(await count('public.profiles'),1);
    await assert.rejects(() => db.query('select public.publish_page($1)',[profile]), /unavailable/);
    await assert.rejects(() => db.query('select public.unpublish_page($1)',[profile]), /unavailable/);
    await assert.rejects(() => db.query("insert into storage.objects(bucket_id,name) values ('page-assets',$1)",[path]), /row-level security/);
    await as('authenticated',owner);
    await assert.rejects(() => db.query("insert into public.profiles(user_id,slug) values ($1,'duplicate')",[owner]), /unique constraint/);
    await assert.rejects(() => db.query("insert into public.events(profile_id,event_type) values ($1,'page_view')",[profile]), /permission denied/);
    await assert.rejects(() => db.query("insert into public.links(profile_id,title,url) values ($1,'Wrong','https://example.com')",[second]), /row-level security/);
    await assert.rejects(() => db.query('insert into public.published_pages(profile_id,slug,snapshot) values ($1,$2,$3)',[profile,'forged',{}]), /permission denied/);
    await db.query("insert into storage.objects(bucket_id,name) values ('page-assets',$1),('page-assets',$2)",[path,replacement]);
    await db.query("update public.profiles set primary_cta_label='Contato', photo_path=$1, logo_path=null where id=$2",[path,profile]);
    await db.query('select public.publish_page($1)',[profile]);
    const before = (await db.query('select snapshot from public.published_pages')).rows[0].snapshot;
    assert.equal(before.content.bio,'Latest legacy');
    assert.equal('user_id' in before,false);
    assert.equal('is_published' in before.content,false);
    for (const change of [
      "theme = '{\"primary\":null,\"background\":\"#ffffff\",\"font\":\"sans\",\"cards\":\"rounded\"}'",
      "bio = repeat('x',3001)", "instagram_url = 'javascript:alert(1)'",
      "service_modes = array['']", `logo_path = '${other}/logo/${other}.png'`,
    ]) {
      await db.exec('begin');
      await db.exec(`update public.profiles set ${change} where id='${profile}'`);
      await assert.rejects(() => db.query('select public.publish_page($1)',[profile]));
      await db.exec('rollback');
      assert.deepEqual((await db.query('select snapshot from public.published_pages')).rows[0].snapshot,before);
    }
    await db.query("update public.profiles set bio='Private edit',photo_path=$1,slug='ana-new' where id=$2",[replacement,profile]);
    assert.deepEqual((await db.query('select snapshot from public.published_pages')).rows[0].snapshot,before);
    await as('anon');
    assert.equal(await count('storage.objects'),1);
    assert.equal((await db.query('select name from storage.objects')).rows[0].name,path);
    await as('authenticated',other);
    await assert.rejects(() => db.query("update public.profiles set slug='ana' where id=$1",[second]), /Slug already/);
    await as('authenticated',owner);
    await db.query("update public.profiles set primary_cta_label='' where id=$1",[profile]);
    await assert.rejects(() => db.query('select public.publish_page($1)',[profile]), /Invalid contact/);
    assert.deepEqual((await db.query('select snapshot from public.published_pages')).rows[0].snapshot,before);
    await db.query("update public.profiles set primary_cta_label='Contato' where id=$1",[profile]);
    await db.query('select public.publish_page($1)',[profile]);
    assert.equal((await db.query('select slug from public.published_pages')).rows[0].slug,'ana-new');
    await db.query("delete from storage.objects where name=$1",[replacement]);
    assert.equal(await count('storage.objects'),2); // Immutable even for owner.
    await db.query('select public.unpublish_page($1)',[profile]);
    await db.query('select public.unpublish_page($1)',[profile]); // Idempotent.
    await as('anon');
    assert.equal(await count('public.published_pages'),0);
    assert.equal(await count('storage.objects'),0);
    await as('postgres');
    const diagnostic = await db.exec(await readFile(new URL('../supabase/diagnostics/read_only.sql', import.meta.url),'utf8'));
    const report = diagnostic.flatMap(result => result.rows).find(row => row.linkapsi_diagnostic)?.linkapsi_diagnostic;
    assert.ok(report);
    assert.equal(report.row_counts.find(row => row.table === 'profiles').count,2);
    assert.equal(report.buckets[0].public,false);
    assert.ok(report.policies.some(row => row.policyname === 'page_assets_published_read'));
    assert.equal(JSON.stringify(report).includes('Latest legacy'),false);
    await migration('pending/20261207000400_alpha_editor.sql');
    const alphaCheck = await db.exec(await readFile(new URL('../supabase/diagnostics/alpha_verify.sql',import.meta.url),'utf8'));
    assert.ok(Object.values(alphaCheck[0].rows[0]).every(value=>value===true));
    await as('authenticated',owner);
    await assert.rejects(() => db.query("insert into storage.objects(bucket_id,name) values ('page-assets',$1)",[`${owner}/photo/new.webp`]), /row-level security/);
    await assert.rejects(() => db.query('select public.publish_page($1)',[profile]), /Image publication disabled/);
    await db.query('update public.profiles set photo_path=null,logo_path=null where id=$1',[profile]);
    const blockId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
    const payload = { values: { slug:'ana-editor', professional_name:'Ana',crp:'00/123',bio:'Editor bio',service_modes:['Online'],whatsapp:'5511999999999',areas_of_practice:[],audience:[] },
      template:'essence',theme:{primary:'#123456',background:'#ffffff',font:'serif',cards:'square'},positioning:'Acolhimento',approach:'Abordagem de teste',
      blocks:[{id:blockId,title:'Contato',description:'Descrição pública',url:'https://example.com',icon:'link',is_active:true}] };
    assert.equal((await db.query('select public.save_alpha_draft($1,0) as revision',[payload])).rows[0].revision,1);
    await assert.rejects(() => db.query('select public.save_alpha_draft($1,0)',[payload]),/Draft changed/);
    await db.query('select public.publish_page($1)',[profile]);
    const editorPublished = (await db.query('select snapshot from public.published_pages')).rows[0].snapshot;
    assert.equal(editorPublished.positioning,'Acolhimento');
    assert.equal(editorPublished.blocks[0].description,'Descrição pública');
    payload.values.bio = 'Private editor change'; payload.blocks = [];
    await db.query('select public.save_alpha_draft($1,1)',[payload]);
    await assert.rejects(() => db.query('select public.publish_alpha_page($1,1)',[profile]),/Draft changed/);
    assert.deepEqual((await db.query('select snapshot from public.published_pages')).rows[0].snapshot,editorPublished);
    const invalid = {...payload,blocks:[{id:blockId,title:'',description:'',url:'javascript:bad',icon:'link',is_active:true}]};
    await assert.rejects(() => db.query('select public.save_alpha_draft($1,2)',[invalid]),/Invalid block/);
    assert.equal((await db.query('select editor_revision from public.profiles where id=$1',[profile])).rows[0].editor_revision,2);
    await as('authenticated',other);
    assert.equal((await db.query('select * from public.profiles where id=$1',[profile])).rows.length,0);
    await assert.rejects(() => db.query('select public.save_alpha_draft($1,0)',[payload]),/unique|Slug already/);
    await assert.rejects(() => db.query('select public.publish_page($1)',[profile]),/unavailable/);
    await as('anon');
    await assert.rejects(() => db.query('select public.save_alpha_draft($1,0)',[payload]),/permission denied/);
    assert.equal((await db.query('select snapshot from public.published_pages')).rows[0].snapshot.content.bio,'Editor bio');
    await as('postgres');
    await db.exec('create role authenticator');
    await migration('pending/20261211000500_verified_assets.sql');
    const verified = `${owner}/photo/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.webp`;
    await as('authenticated',owner);
    await assert.rejects(()=>db.query("insert into storage.objects(bucket_id,name) values ('page-assets',$1)",[verified]),/row-level security/);
    await assert.rejects(()=>db.query('select public.attest_page_asset($1,$2,$3,$4)',[verified,owner,'photo','a'.repeat(64)]),/permission denied/);
    await assert.rejects(()=>db.query('select public.save_alpha_draft($1,2)',[{...payload,photo_path:verified}]),/Unverified/);
    await as('linkapsi_asset_writer');
    await db.query("insert into storage.objects(bucket_id,name) values ('page-assets',$1)",[verified]);
    await db.query('select public.attest_page_asset($1,$2,$3,$4)',[verified,owner,'photo','a'.repeat(64)]);
    await assert.rejects(()=>db.query('select * from public.profiles'),/permission denied/);
    await assert.rejects(()=>db.query('delete from storage.objects'),/permission denied/);
    await as('authenticated',other);
    await assert.rejects(()=>db.query('select public.save_alpha_draft($1,0)',[{...payload,photo_path:verified}]),/Unverified/);
    await as('authenticated',owner);
    await db.query('select public.save_alpha_draft($1,2)',[{...payload,photo_path:verified,logo_path:null}]);
    await db.query('select public.publish_alpha_page($1,3)',[profile]);
    const withImage=(await db.query('select snapshot from public.published_pages')).rows[0].snapshot;
    assert.equal(withImage.photo_path,verified);
    await db.query('select public.save_alpha_draft($1,3)',[{...payload,photo_path:null,logo_path:null}]);
    assert.deepEqual((await db.query('select snapshot from public.published_pages')).rows[0].snapshot,withImage);
    await as('anon');
    assert.equal((await db.query('select name from storage.objects')).rows[0].name,verified);
  } finally { await db.close(); }
});
