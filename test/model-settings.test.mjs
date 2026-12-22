// SPDX-License-Identifier: MPL-2.0
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {html} from '../view.mjs';
import {configured} from '../catalog.mjs';

async function settings(model=''){
 const fields=new Map(), el=()=>({value:'',setAttribute(){},replaceChildren(...items){this.items=items},focus(){}});
 const get=id=>{if(!fields.has(id))fields.set(id,el());return fields.get(id)};
 const document={getElementById:get,createElement:el,querySelector:get,addEventListener(){},querySelectorAll:()=>[...fields.values()]};
 const saved=[];
 const mewu={ready:Promise.resolve(),on(){},async call({type,config}){
   if(type==='get')return {profiles:[{id:'codex',args:[]}],connections:{codex:{model,executable:'/demo'}}};
   if(type==='test')return {ok:true,models:[{id:'new',name:'New',default:true}]};
   if(type==='save'){saved.push(config.model);return {saved:true,config}}
   throw Error(type);
 }};
 runInNewContext(html.split('<script>')[1].split('</script>')[0],{document,mewu,addEventListener(){}});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(get('executable').value,'/demo');
 return {get,saved};
}
test('refresh and save preserve a dynamic client default',async()=>{
 const {get,saved}=await settings();
 await get('test').onclick();
 assert.equal(get('model').value,'');
 assert.match(get('status').textContent,/已读取/);
 await get('save').onclick();assert.deepEqual(saved,['']);
});
test('a retired explicit choice is flagged, never silently replaced; user can return to default',async()=>{
 const {get,saved}=await settings('old');
 await get('test').onclick();
 assert.match(get('error').textContent,/不在当前列表/);
 assert.equal(get('model').value,'old');
 get('choose-model').onclick();
 assert.equal(get('models').items[0].textContent,'使用客户端默认模型');
 get('models').items[0].onpointerdown({preventDefault(){}});
 await get('save').onclick();assert.deepEqual(saved,['']);
});
test('explicit choice survives a refresh and can be set from the menu',async()=>{
 const {get,saved}=await settings('new');await get('test').onclick();
 assert.equal(get('error').textContent,'');
 get('choose-model').onclick();
 get('models').items[1].onpointerdown({preventDefault(){}});
 await get('save').onclick();assert.deepEqual(saved,['new']);
});
test('missing profile returns a connection error before any child launch',async()=>{
 await assert.rejects(configured({configuration:{get:async()=>({})}},{id:'hermes'}),{providerCode:'CONNECTION_FAILED'});
});
