/* eslint-disable @typescript-eslint/no-require-imports */
// Compile the real pure TS modules in memory; no application/network dependencies.
const ts = require('typescript');
const fs = require('node:fs');
require.extensions['.ts'] = (module, file) => module._compile(ts.transpileModule(fs.readFileSync(file, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true },
}).outputText, file);
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validateProfile, textFields } = require('../src/app/dashboard/profile-data.ts');
const { validateDraftPage, defaultTheme, isWebUrl } = require('../src/lib/domain/page.ts');
const { assetPath, ownsAsset, validateAsset, MAX_ASSET_BYTES } = require('../src/lib/domain/assets.ts');
const { prepareImage } = require('../src/lib/domain/prepare-image.ts');
const { validateEditor, editorSnapshot, editorDefaults, contrastText } = require('../src/lib/domain/editor.ts');
const user = '11111111-1111-4111-8111-111111111111';
const values = () => ({ ...Object.fromEntries(textFields.map(([f]) => [f, ''])), slug: 'ana-silva',
  professional_name: 'Ana', crp: '00/123', bio: 'Psicóloga', service_modes: 'Online', whatsapp: '11999999999' });

test('editor validates untrusted payload, blocks, templates and safe preview', () => {
  const data = {...editorDefaults,values:values()};
  assert.deepEqual(validateEditor(data,true),[]);
  for (const invalid of [null,{}, {...data,template:'evil'}, {...data,positioning:'x'.repeat(301)}, {...data,blocks:[{id:user,title:'x',description:'',url:'javascript:alert(1)',icon:'link',is_active:true}]}]) assert.ok(validateEditor(invalid).length);
  const snapshot = editorSnapshot(data);
  assert.equal(snapshot.content.whatsapp,'5511999999999');
  assert.equal('slug' in snapshot.content,false);
  assert.equal('is_published' in snapshot.content,false);
  assert.equal(contrastText('#ffffff'),'#000000');
  assert.equal(contrastText('#000000'),'#ffffff');
});
test('publication accepts valid profile and normalizes WhatsApp', () => {
  const result = validateProfile(values(), true);
  assert.deepEqual(result.errors, []);
  assert.equal(result.data.whatsapp, '5511999999999');
});
test('URL CTA requires label even when WhatsApp is available; partial drafts allowed', () => {
  const input = { ...values(), primary_cta_url: 'https://example.com' };
  assert.ok(validateProfile(input, true).errors.some(e => e.includes('texto do CTA')));
  assert.deepEqual(validateProfile(input, false).errors, []);
  assert.deepEqual(validateProfile({ ...input, primary_cta_label: 'Agendar' }, true).errors, []);
});
test('required fields, whitespace, slug, URLs, limits and list bounds', () => {
  for (const input of [
    { professional_name: '  ' }, { bio: 'x'.repeat(3001) }, { slug: 'A B' }, { slug: 'a'.repeat(81) },
    { instagram_url: 'javascript:alert(1)' }, { primary_cta_url: 'https://user:pass@example.com' },
    { whatsapp: '123' }, { service_modes: '  ' }, { audience: 'x'.repeat(81) },
    { audience: Array.from({length:21}, (_,i) => String(i)).join('\n') },
  ]) assert.ok(validateProfile({ ...values(), ...input }, true).errors.length);
  assert.deepEqual(validateProfile({ ...values(), service_modes: 'Online\nOnline' }, true).data.service_modes, ['Online']);
});
test('ownership, theme and block validation', () => {
  const page = { id: 'profile', user_id: user, values: values(), template: 'elegance', theme: defaultTheme,
    photo_path: null, logo_path: null, blocks: [] };
  assert.deepEqual(validateDraftPage(page, user), []);
  assert.ok(validateDraftPage(page, 'another').length);
  assert.ok(validateDraftPage({ ...page, theme: {...defaultTheme, primary: 'url(evil)'} }, user).length);
  assert.ok(validateDraftPage({ ...page, blocks: [{id:'a',profile_id:'other',title:'x',url:'javascript:x',position:-1,icon:'none'}] }, user).length);
  assert.equal(isWebUrl('https://example.com/a?b=c'), true);
  assert.equal(isWebUrl('https://user:pass@example.com'), false);
});
test('asset signatures, size, owner paths and traversal', () => {
  assert.equal(validateAsset(Uint8Array.from([255,216,255]), 'image/jpeg'), 'image/jpeg');
  assert.throws(() => validateAsset(Uint8Array.from([60,115,118,103]), 'image/svg+xml'));
  assert.throws(() => validateAsset(new Uint8Array(MAX_ASSET_BYTES + 1), 'image/png'));
  assert.throws(() => validateAsset(Uint8Array.from([255,216,255]), 'image/png'));
  const path = assetPath(user, 'photo', user, 'image/jpeg');
  assert.equal(ownsAsset(path,user), true);
  assert.equal(ownsAsset(path,'22222222-2222-4222-8222-222222222222'), false);
  assert.equal(ownsAsset(`${user}/photo/../secret.jpg`, user), false);
  assert.throws(() => assetPath('../', 'photo', user, 'image/jpeg'));
});
test('image decoder rejects truncated files and oversized dimensions, normalizes real PNG', async () => {
  const sharp = require('sharp');
  await assert.rejects(() => prepareImage(Uint8Array.from([255,216,255]), 'image/jpeg'));
  const png = await sharp({ create: { width: 16, height: 16, channels: 3, background: '#fff' } }).png().toBuffer();
  const output = await prepareImage(png,'image/png');
  const info = await sharp(output).metadata();
  assert.equal(info.format,'webp');
  assert.equal(info.exif,undefined);
  const cropped=await sharp(await prepareImage(png,'image/png',{left:.25,top:.25,width:.5,height:.5})).metadata();
  assert.equal(cropped.width,8);assert.equal(cropped.height,8);
  await assert.rejects(()=>prepareImage(png,'image/png',{left:-1,top:0,width:1,height:1}),/Recorte/);
  await assert.rejects(()=>prepareImage(png,'image/png',{left:0,top:0,width:2,height:1}),/Recorte/);
  const wide = await sharp({ create: { width: 4097, height: 1, channels: 3, background: '#fff' } }).png().toBuffer();
  await assert.rejects(() => prepareImage(wide,'image/png'), /4096/);
});

test('extended appearance is allowlisted, persists in preview and blocks insufficient publication contrast',()=>{
 const data={...editorDefaults,values:values(),theme:{...editorDefaults.theme,button:'#123456',buttonText:'#ffffff',text:'#111111',heading:'#222222'},blocks:[{id:user,title:'Agenda',description:'',url:'https://example.com',icon:'calendar',is_active:true}]};
 assert.deepEqual(validateEditor(data,true),[]);
 assert.equal(editorSnapshot(data).theme.button,'#123456');assert.equal(editorSnapshot(data).blocks[0].icon,'calendar');
 for(const theme of [{...data.theme,evil:'#ffffff'},{...data.theme,text:'url(x)'},{...data.theme,text:null}])assert.ok(validateEditor({...data,theme}).length);
 const low={...data,theme:{...data.theme,buttonText:'#123456'}};
 assert.deepEqual(validateEditor(low,false),[]);assert.ok(validateEditor(low,true).some(e=>e.includes('contraste')));
});
test('normalization strips EXIF/GPS, preserves transparent logos and rejects pixel overflow',async()=>{
 const sharp=require('sharp');
 const source=await sharp({create:{width:10,height:20,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).png().withExif({IFD0:{Artist:'PRIVATE'},IFD3:{GPSLatitudeRef:'N',GPSLatitude:'1/1 1/1 1/1'}}).toBuffer();
 const result=await prepareImage(source,'image/png');const metadata=await sharp(result).metadata();
 assert.equal(metadata.exif,undefined);assert.equal(metadata.hasAlpha,true);assert.equal(metadata.width,10);assert.equal(metadata.height,20);
 const raw=await sharp(result).raw().toBuffer();assert.equal(raw[3],0);
 const oversized=await sharp({create:{width:4096,height:4096,channels:3,background:'white'}}).png().toBuffer();
 await assert.rejects(()=>prepareImage(oversized,'image/png'));
});
