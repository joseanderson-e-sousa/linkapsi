/* eslint-disable @typescript-eslint/no-require-imports */
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const ts=require('typescript');
const {renderToStaticMarkup}=require('react-dom/server');
const React=require('react');
const cache=new Map();
function load(file){
 file=path.resolve(file);if(cache.has(file))return cache.get(file).exports;
 const loaded={exports:{}};cache.set(file,loaded);
 const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
 new Function('require','module','exports',code)(id=>{
  if(!id.startsWith('.')&&!id.startsWith('@/'))return require(id);
  const local=id.startsWith('@/')?path.resolve('src',id.slice(2)):path.resolve(path.dirname(file),id);
  return load(['.ts','.tsx'].map(ext=>local+ext).find(p=>fs.existsSync(p)));
 },loaded,loaded.exports);return loaded.exports;
}
const {PublicPage}=load('src/components/public-page.tsx');
const {templatePresets}=load('src/lib/template-presets.ts');
const {contrastText}=load('src/lib/domain/editor.ts');
function snapshot(template){return {version:1,template,theme:templatePresets[template].theme,photo_path:null,logo_path:null,assets:[],content:{professional_name:'Nome de teste',crp:'00/000',bio:'',service_modes:[],areas_of_practice:[],audience:[],city:'',whatsapp:'5511999999999',primary_cta_label:'Agendar',primary_cta_url:'https://wa.me/5511999999999',instagram_url:''},blocks:[]};}
test('three public templates keep semantic composition, private data out and no invented empty content',()=>{
 for(const template of Object.keys(templatePresets)){
  const data=snapshot(template);data.user_id='PRIVATE-OWNER';data.email='PRIVATE-EMAIL';
  const html=renderToStaticMarkup(React.createElement(PublicPage,{snapshot:data}));
  assert.match(html,new RegExp('professional-'+template));assert.match(html,/<h1>Nome de teste<\/h1>/);
  assert.doesNotMatch(html,/Linkapsi|PsicoMachine|PRIVATE-|Sobre meu trabalho|Sua apresentação profissional aparecerá aqui/);
  assert.equal((html.match(/href="https:\/\/wa.me\/5511999999999"/g)||[]).length,1);
 }
});
test('renderer rejects unsafe destinations and does not duplicate the primary action as a block',()=>{
 const data=snapshot('minimal');data.blocks=[{id:'x',title:'Bad',url:'javascript:alert(1)',icon:'link'},{id:'y',title:'Duplicate',url:data.content.primary_cta_url,icon:'phone'},{id:'z',title:'Safe',description:'Description',url:'https://example.invalid',icon:'none'}];
 const html=renderToStaticMarkup(React.createElement(PublicPage,{snapshot:data}));
 assert.doesNotMatch(html,/javascript:|Duplicate/);assert.match(html,/Description/);assert.match(html,/rel="noopener noreferrer"/);
});
function luminance(hex){const a=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722;}
function ratio(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
test('approved template text/surface and action palettes meet AA; extreme custom colors retain legible text',()=>{
 for(const preset of Object.values(templatePresets)){assert.ok(ratio(preset.text,preset.theme.background)>=4.5);assert.ok(ratio(preset.text,preset.surface)>=4.5);assert.ok(ratio(contrastText(preset.theme.primary),preset.theme.primary)>=4.5);}
 for(const color of ['#000000','#ffffff','#ff0000','#00ff00','#0000ff','#777777','#ffff00'])assert.ok(ratio(contrastText(color),color)>=4.5);
});

test('explicit colors and icons render identically for draft and public; accent text retains contrast',()=>{
 const data=snapshot('elegance');data.theme={...data.theme,primary:data.theme.background,button:'#123456',buttonText:'#ffffff',heading:'#222222',text:'#111111'};
 data.blocks=[{id:'x',title:'Contato',url:'https://example.com',icon:'phone'}];
 const html=renderToStaticMarkup(React.createElement(PublicPage,{snapshot:data}));
 assert.equal(html,renderToStaticMarkup(React.createElement(PublicPage,{snapshot:data,draft:true})));
 assert.match(html,/--page-button:#123456/);assert.match(html,/--page-heading:#222222/);assert.match(html,/--page-accent-text:#111111/);assert.match(html,/lucide-phone/);
 assert.doesNotMatch(html,/\/demo\//);
});
