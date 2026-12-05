import {normalize} from './model.js';
import {art} from './visuals.js';
export const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const readerCss = 'html{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#11101b;color:#fff2ea;font:16px/1.55 system-ui,sans-serif}main{margin:auto;max-width:650px;padding:56px 16px 80px}header{text-align:center;margin:8px 0 48px}.eyebrow,.cut-no{color:#ffc482;font-size:.72rem;letter-spacing:.16em;font-weight:800}h1{font-size:clamp(29px,6vw,51px);line-height:1.13;overflow-wrap:anywhere;margin:.4em 0}figure{margin:0 0 52px;background:#1d1a2a;border-radius:17px;overflow:hidden;border:1px solid #3c354c}.canvas{min-height:90px;overflow:hidden}.canvas svg,.canvas img{display:block;width:100%;height:auto}figcaption{padding:18px 22px 22px}figcaption b{color:#ffcf99;margin-left:9px}figcaption p{margin:6px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}.end{text-align:center;color:#c8bbcd}.end a{display:inline-block;background:#ffc482;color:#221427;font-weight:800;padding:12px 21px;border-radius:12px;text-decoration:none}.end a:focus-visible{outline:2px solid #fff;outline-offset:4px}@keyframes entry{from{transform:scale(1.035);filter:brightness(.78)}to{transform:none;filter:none}}@keyframes appear{from{opacity:0;transform:translateY(7px)}to{opacity:1;transform:none}}@keyframes light{0%{opacity:.14}58%{opacity:1}100%{opacity:.73}}@keyframes drift{from{transform:translateX(-32px)}to{transform:translateX(10px)}}@media(prefers-reduced-motion:no-preference){.seen.reveal .canvas{animation:entry 750ms ease-out both}.seen.reveal p,.seen.glow p,.seen.drift p{animation:appear 280ms 320ms ease-out both}.seen.glow .light{animation:light 1.5s ease-out both}.seen.drift .fog{animation:drift 2.4s ease-out both}.seen.glow .uploaded{animation:entry 1.4s ease-out both}.seen.drift .uploaded{animation:entry 2.4s ease-out both}}';
export function panels(draft) {
  const episode = normalize(draft);
  return episode.scenes.map((cut,i) => {
    let media = cut.art === 'custom' ? '<img class="uploaded" src="'+cut.image+'" alt="장면 이미지">' : art[cut.art];
    // Duplicate IDs would make references resolve to the wrong SVG. Namespace by cut.
    if (cut.art !== 'custom') media = media.replace(/id="([a-z]{2})"/g, 'id="c'+i+'-$1"').replace(/url\(#([a-z]{2})\)/g,'url(#c'+i+'-$1)');
    return '<figure class="'+cut.motion+'"><div class="canvas">'+media+'</div><figcaption><span class="cut-no">CUT '+String(i+1).padStart(2,'0')+'</span>'+(cut.speaker ? '<b>'+escape(cut.speaker)+'</b>' : '')+'<p>'+escape(cut.line)+'</p></figcaption></figure>';
  }).join('');
}
export function readerBody(draft) {
  const e = normalize(draft);
  return '<main><header><span class="eyebrow">ZETA WEBTOON STUDIO · EP. 01</span><h1>'+escape(e.title || '제목 없는 이야기')+'</h1></header>'+panels(e)+'<footer class="end">'+(e.plot ? '<a href="'+escape(e.plot)+'" target="_blank" rel="noopener noreferrer">나도 이 이야기 플레이하기 ↗</a>' : '<span>FIN · EPISODE 01</span>')+'</footer></main>';
}
export function animate(root) {
  if (typeof IntersectionObserver === 'undefined') return;
  const observer = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('seen'); observer.unobserve(e.target); }
  }),{threshold:.20});
  for (const p of root.querySelectorAll('figure')) observer.observe(p);
  return observer;
}
export function exportHtml(draft) {
  return '<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; script-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>'+escape(normalize(draft).title || '제타 웹툰')+'</title><style>'+readerCss+'</style>'+readerBody(draft)+'<script>('+animate.toString()+')(document)</script></html>';
}
