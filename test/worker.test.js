import {test} from 'node:test';
import assert from 'node:assert/strict';
test('worker registers selection-only menu and writes only explicitly selected text',async()=>{
  const cb={}, data={};let menu,opened;
  const event=n=>({addListener(fn){cb[n]=fn;}});
  globalThis.chrome={
    runtime:{onInstalled:event('install'),onMessage:event('message'),getURL:p=>'chrome-extension://unit/'+p,getContexts:async()=>[]},
    action:{onClicked:event('toolbar')},contextMenus:{onClicked:event('clip'),removeAll:done=>done(),create:m=>{menu=m;}},
    storage:{local:{get:async()=>data,set:async v=>{Object.assign(data,v);}}},
    tabs:{create:async v=>{opened=v.url;}}
  };
  await import('../src/worker.js');
  cb.install();assert.deepEqual(menu.contexts,['selection']);assert.deepEqual(menu.documentUrlPatterns,['https://zeta-ai.io/*','https://www.zeta-ai.io/*']);
  cb.clip({menuItemId:'clip',selectionText:'선택한 문장만',pageUrl:'https://zeta-ai.io/ko/chat/private-id'});
  for(let i=0;i<10&&!opened;i++) await new Promise(resolve=>setImmediate(resolve));
  assert.ok(opened.endsWith('editor.html'));assert.equal(data['episode-v1'].scenes[0].line,'선택한 문장만');
  assert.doesNotMatch(JSON.stringify(data),/private-id/);
  assert.equal(cb.message({type:'save-episode',draft:{}},{url:'https://zeta-ai.io'},()=>{}),undefined);
});
