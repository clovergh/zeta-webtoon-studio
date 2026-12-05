import {test} from 'node:test';
import assert from 'node:assert/strict';
import {capture,normalize,zetaUrl,validImage,sample} from '../src/model.js';
import {exportHtml,panels} from '../src/reader.js';
const slug='ad0cb0c1-ed8f-4390-b089-d9495a34f782';
const base='https://zeta-ai.io';
test('capture appends only selected text and strips its surrounding session address', () => {
  const r=capture(sample,'  내가 문을 열었다.  ',base+'/ko/chats/private?token=secret');
  assert.equal(r.draft.scenes.at(-1).line,'내가 문을 열었다.');
  assert.equal(r.draft.scenes.length,5);assert.equal(sample.scenes.length,4);
  assert.doesNotMatch(JSON.stringify(r),/private|secret/);
});
test('capture rejects empty selections, non-zeta hosts and sixth cut',()=>{
  assert.ok(capture({},'test',base+'.bad.example/').error);
  assert.ok(capture({},'    ',base).error);
  assert.ok(capture({scenes:Array(5).fill({})},'test',base).error);
});
test('capture explicitly trims a long selection on a Unicode code point boundary',()=>{
  const r=capture({},'🌌'.repeat(500),base);
  assert.equal(r.truncated,true);assert.equal([...r.draft.scenes[0].line].length,480);
});
test('only a public HTTPS plot link may be included, without tracking',()=>{
  assert.equal(zetaUrl(base+'/ko/plots/'+slug+'/profile?secret=1#token',true),base+'/ko/plots/'+slug+'/profile');
  for (const v of ['http://zeta-ai.io','https://u@zeta-ai.io/ko/plots/'+slug, base+'/ko/chat/'+slug, base+'/ko/plots/'+slug+'/play','javascript:alert(1)']) assert.equal(zetaUrl(v,true),'');
});
test('imported raster image types are constrained',()=>{
  assert.ok(validImage('data:image/png;base64,YQ=='));
  assert.ok(!validImage('data:image/svg+xml;base64,YQ=='));
  assert.ok(!validImage('https://example.test/pixel.png'));assert.ok(!validImage('data:image/png;base64,YQ==" onerror="boom'));
});
test('unrecognized scene/motion/sensitive inputs normalize safely',()=>{
  assert.deepEqual(normalize({scenes:[{art:'custom',image:'javascript:1',motion:'toString',line:'  a ' }]}).scenes[0],{art:'harbor',image:'',motion:'reveal',speaker:'',line:'a'});
});
test('HTML escapes arbitrary title and dialogue and embeds no remote art',()=>{
  const html=exportHtml({title:'</title><img src=x onerror=alert(1)>',scenes:[{line:'<script>window.pwn=true</script>',speaker:'<em>Me</em>'}]});
  assert.match(html,/&lt;script&gt;window.pwn=true/);assert.doesNotMatch(html,/<img src=x|<em>|<script>window.pwn/);
  assert.match(html,/default-src 'none'/);assert.match(html,/prefers-reduced-motion/);
  assert.doesNotMatch(html,/나도 이 이야기 플레이하기/);
});
test('safe source CTA and distinct SVG IDs',()=>{
  const scene={line:'A',art:'harbor'};
  const html=exportHtml({plot:base+'/ko/plots/'+slug,scenes:[scene,scene]});
  assert.match(html,/나도 이 이야기 플레이하기/);assert.match(html,/noopener noreferrer/);
  assert.match(html,/url\(#c0-hs\)/);assert.match(html,/url\(#c1-hs\)/);
});
test('sample has four distinct illustrated cuts and motion',()=>{
  assert.equal(sample.scenes.length,4);
  assert.equal(new Set(sample.scenes.map(s=>s.art)).size,4);
  assert.equal((panels(sample).match(/<figure/g)||[]).length,4);
});
