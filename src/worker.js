import {capture, draftKey, normalize, patterns} from './model.js';
const page = chrome.runtime.getURL('editor.html');
const noticeKey = 'notice-v1';
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => chrome.contextMenus.create({
    id:'clip',contexts:['selection'],documentUrlPatterns:patterns,title:'웹툰에 선택한 대사 추가'
  }));
});
async function openEditor() {
  const [tab] = await chrome.runtime.getContexts({contextTypes:['TAB'],documentUrls:[page]});
  if (tab) {
    try {
      await chrome.tabs.update(tab.tabId,{active:true});
      return await chrome.windows.update(tab.windowId,{focused:true});
    } catch { /* The editor may have just closed. Open another tab. */ }
  }
  return chrome.tabs.create({url:page});
}
let pending = Promise.resolve();
function serial(task) {
  const next = pending.then(task);
  pending = next.catch(console.error);
  return next;
}
chrome.action.onClicked.addListener(() => { serial(openEditor); });
chrome.contextMenus.onClicked.addListener((info) => {
  if (info.menuItemId !== 'clip') return;
  serial(async () => {
    const saved = await chrome.storage.local.get(draftKey);
    const result = capture(saved[draftKey],info.selectionText,info.pageUrl);
    const noticeText = result.error || (result.truncated ? '선택한 대사를 앞 480자까지 추가했어요.' : '선택한 대사를 새 컷에 추가했어요.');
    const notice = {text:noticeText,id:crypto.randomUUID()};
    await chrome.storage.local.set(result.draft ? {[draftKey]:result.draft,[noticeKey]:notice} : {[noticeKey]:notice});
    await openEditor();
  });
});
chrome.runtime.onMessage.addListener((message,sender,respond) => {
  if (sender.url !== page || message?.type !== 'save-episode') return;
  serial(async () => {
    await chrome.storage.local.set({[draftKey]:normalize(message.draft)});
  }).then(() => respond({ok:true}), () => respond({ok:false}));
  return true;
});
