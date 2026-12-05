import {artOptions,motions,normalize,draftKey,sample,limit,zetaUrl,validImage} from './model.js';
import {exportHtml} from './reader.js';
const $ = (name) => document.getElementById(name);
const noticeKey = 'notice-v1';
const persisted = await chrome.storage.local.get([draftKey,noticeKey]);
let draft = normalize(persisted[draftKey]);
let previewTimer, bannerTimer, saving = Promise.resolve(), knownNotice = persisted[noticeKey] || '';
const show = (text) => {
  clearTimeout(bannerTimer);
  $('status').textContent = text;
  bannerTimer = setTimeout(() => { $('status').textContent = ''; },4100);
};
const redrawPreview = () => {
  clearTimeout(previewTimer);
  $('preview').srcdoc = exportHtml(draft);
};
function persist() {
  const snapshot = normalize(draft);
  saving = saving.catch(()=>{}).then(async () => {
    const response = await chrome.runtime.sendMessage({type:'save-episode',draft:snapshot});
    if (!response?.ok) throw new Error('save');
  }).catch(() => show('초안을 저장하지 못했어요. 편집 중인 화면에서 HTML을 먼저 내보내 주세요.'));
  $('export').disabled = !draft.scenes.some(scene => scene.line.trim());
  clearTimeout(previewTimer);
  previewTimer = setTimeout(redrawPreview,360);
}
function fillOptions(select, choices, value, usableCustom) {
  for (const [key,name] of Object.entries(choices)) {
    const option = new Option(name,key,key===value,key===value);
    if (key==='custom' && !usableCustom) option.disabled=true;
    select.add(option);
  }
}
async function localImage(file) {
  if (!['image/png','image/jpeg','image/webp'].includes(file.type) || file.size>15*1024*1024) throw new Error('PNG, JPEG, WebP 이미지(15MB 이하)만 넣을 수 있어요.');
  const bitmap = await createImageBitmap(file);
  try {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d',{alpha:true});
    for (const max of [1200,900,650]) {
      const ratio=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
      c.width=Math.max(1,Math.round(bitmap.width*ratio));
      c.height=Math.max(1,Math.round(bitmap.height*ratio));
      ctx.drawImage(bitmap,0,0,c.width,c.height);
      const uri = c.toDataURL('image/webp',.81);
      if (validImage(uri)) return uri;
    }
    throw new Error('이미지를 줄일 수 없어요. 조금 더 작은 이미지를 넣어 주세요.');
  } finally { bitmap.close(); }
}
function renderCards() {
  $('count').textContent = draft.scenes.length+' / '+limit;
  $('add').disabled = draft.scenes.length>=limit;
  const list = $('cards');
  list.replaceChildren();
  if (!draft.scenes.length) {
    const el=document.createElement('p');
    el.className='empty';
    el.textContent='대사를 고르면 여기에 첫 장면이 생겨요. 샘플로 먼저 둘러볼 수도 있어요.';
    list.append(el);
  }
  draft.scenes.forEach((cut,i) => {
    const card=$('card').content.firstElementChild.cloneNode(true);
    const find=s=>card.querySelector('.'+s);
    find('num').textContent='CUT '+String(i+1).padStart(2,'0');
    for (const field of ['speaker','line']) {
      find(field).value=cut[field];
      find(field).addEventListener('input', e=>{cut[field]=e.target.value;persist();});
    }
    fillOptions(find('art'),artOptions,cut.art,cut.image);
    fillOptions(find('motion'),motions,cut.motion);
    for (const field of ['art','motion']) find(field).addEventListener('change',e=>{cut[field]=e.target.value;persist();});
    for (const [dir,offset] of [['up',-1],['down',1]]) {
      find(dir).disabled=i+offset<0 || i+offset>=draft.scenes.length;
      find(dir).addEventListener('click',()=>{
        [draft.scenes[i],draft.scenes[i+offset]]=[draft.scenes[i+offset],draft.scenes[i]];
        renderCards();persist();list.children[i+offset].querySelector('.speaker').focus();
      });
    }
    find('remove').onclick=()=>{draft.scenes.splice(i,1);renderCards();persist();};
    find('file').onchange=async e=>{
      const file=e.target.files[0];if(!file)return;
      try { const uri=await localImage(file); if(!draft.scenes.includes(cut))return; cut.image=uri;cut.art='custom';renderCards();persist();show('내 그림을 추가했어요.');}
      catch(err){show(err.message || '이미지를 열 수 없어요.');}
    };
    list.append(card);
  });
}
function drawEditor() {
  $('title').value=draft.title;$('plot').value=draft.plot;
  $('plot').removeAttribute('aria-invalid');
  $('plot-help').textContent='링크를 넣으면 독자가 같은 플롯에서 자기 이야기를 시작할 수 있어요.';
  $('export').disabled = !draft.scenes.some(scene => scene.line.trim());
  renderCards();redrawPreview();
}
$('title').oninput=e=>{draft.title=e.target.value;persist();};
$('plot').oninput=e=>{
  const raw=e.target.value.trim();
  draft.plot=zetaUrl(raw,true);
  const invalid=!!raw && !draft.plot;
  $('plot').setAttribute('aria-invalid',String(invalid));
  $('plot-help').textContent=invalid ? '공개 플롯 소개 주소를 넣어 주세요. 개인 채팅 주소는 내보내지 않아요.' : '링크를 넣으면 독자가 같은 플롯에서 자기 이야기를 시작할 수 있어요.';
  persist();
};
$('add').onclick=()=>{
  if(draft.scenes.length>=limit)return;
  draft.scenes.push({speaker:'',line:'',art:'harbor',motion:'reveal',image:''});
  renderCards();persist();$('cards').lastElementChild.querySelector('textarea').focus();
};
$('clear').onclick=()=>{
  if(!draft.scenes.length&&!draft.title)return;
  if(!confirm('지금 작성한 초안을 비울까요?'))return;
  draft=normalize(null);drawEditor();persist();show('초안을 비웠어요.');
};
$('sample').onclick=()=>{
  if((draft.scenes.length||draft.title) && !confirm('현재 초안을 샘플 한 화로 바꿀까요?'))return;
  draft=normalize(sample);drawEditor();persist();show('창작 샘플 4컷을 불러왔어요.');
};
$('replay').onclick=redrawPreview;
$('export').onclick=()=>{
  if ($('plot').getAttribute('aria-invalid')==='true') {show('잘못된 원본 링크를 지우거나 수정한 뒤 내보내 주세요.');$('plot').focus();return;}
  if(draft.scenes.some(c=>!c.line.trim())){show('모든 컷에 대사나 지문을 넣어 주세요.');return;}
  const a=document.createElement('a');
  const uri=URL.createObjectURL(new Blob([exportHtml(draft)],{type:'text/html;charset=utf-8'}));
  a.href=uri;a.download=(draft.title.trim().replace(/[\\/:*?"<>|]/g,'_').slice(0,45)||'zeta-webtoon')+'.html';
  a.click();setTimeout(()=>URL.revokeObjectURL(uri),1000);
  show('HTML로 내보냈어요. 공개 전 대사와 그림의 공유 권한을 확인해 주세요.');
};
chrome.storage.onChanged.addListener(async (changes,area)=>{
  if(area!=='local'||!changes[noticeKey]?.newValue)return;
  knownNotice=changes[noticeKey].newValue;
  if(changes[draftKey]) {
    await saving;
    const now=await chrome.storage.local.get(draftKey);
    draft=normalize(now[draftKey]);drawEditor();
  }
  show(knownNotice.text);
});
drawEditor();
if(knownNotice?.text) show(knownNotice.text);
