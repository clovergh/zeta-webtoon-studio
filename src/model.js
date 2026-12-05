export const hosts = ['zeta-ai.io','www.zeta-ai.io'];
export const draftKey = 'episode-v1';
export const limit = 5;
export const lengthLimit = 480;
export const artOptions = { harbor:'안개 낀 항구',light:'등불을 든 아이',gate:'물길이 열리는 순간',sea:'바다 너머',custom:'내 이미지' };
export const motions = { reveal:'장면 등장', glow:'빛 한 번', drift:'안개 흐름', still:'정지' };
export const patterns = hosts.map(host => 'https://' + host + '/*');
const chars = (v, n) => typeof v === 'string' ? [...v.trim()].slice(0,n).join('') : '';
export function zetaUrl(value, plotOnly = false) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || !hosts.includes(url.hostname) || url.port || url.username || url.password) return '';
    if (!plotOnly) return url.origin;
    const match = url.pathname.match(/^\/(?:(?:ko|en|ja)\/)?plots\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\/?(?:profile\/?)?$/i);
    return match ? 'https://zeta-ai.io/ko/plots/' + match[1].toLowerCase() + '/profile' : '';
  } catch { return ''; }
}
export function validImage(u) {
  return typeof u === 'string' && u.length <= 700000 && /^data:image\/(?:webp|png|jpeg);base64,[a-z0-9+/=]+$/i.test(u);
}
export function normalize(input) {
  return {
    title: chars(input?.title,70),
    plot: zetaUrl(input?.plot,true),
    scenes: (Array.isArray(input?.scenes) ? input.scenes : []).slice(0,limit).map(s => {
      const image = validImage(s?.image) ? s.image : '';
      const art = Object.hasOwn(artOptions,s?.art) && (s.art !== 'custom' || image) ? s.art : 'harbor';
      return { speaker:chars(s?.speaker,28), line:chars(s?.line,lengthLimit), art, motion:Object.hasOwn(motions,s?.motion) ? s.motion : 'reveal', image };
    })
  };
}
export function capture(draft, text, page) {
  const result = normalize(draft);
  if (!zetaUrl(page)) return {error:'제타 웹에서 고른 대사만 가져올 수 있어요.'};
  const line = chars(text,lengthLimit);
  if (!line) return {error:'대사를 먼저 드래그해 주세요.'};
  if (result.scenes.length === limit) return {error:'한 화에는 최대 5컷까지 담을 수 있어요. 기존 컷을 지운 뒤 추가해 주세요.'};
  result.scenes.push({speaker:'',line,art:['harbor','light','gate','sea'][result.scenes.length % 4],motion:'reveal',image:''});
  return {draft:result,truncated:[...text.trim()].length > lengthLimit};
}
export const sample = normalize({
  title:'물길이 열리는 밤',
  scenes:[
    {speaker:'나',line:'지도에는 분명 여기라고 적혀 있었다.\n그런데 항구에는 배가 한 척도 없었다.',art:'harbor',motion:'drift'},
    {speaker:'등불을 든 아이',line:'그 배는 물에 떠 있지 않아.\n등불을 끄면 길이 보일 거야.',art:'light',motion:'glow'},
    {speaker:'나',line:'나는 등불을 껐다.\n검은 물 위에 별이 하나씩 켜졌다.',art:'gate',motion:'glow'},
    {speaker:'등불을 든 아이',line:'이제 골라. 건너갈래, 아니면 해가 뜰 때까지 기다릴래?',art:'sea',motion:'reveal'}
  ]
});
