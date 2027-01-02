/* you click the icon on the tab that is playing music. this hands that one tab's sound to the visualizer, and nothing else */
const PAGE = 'https://julianm2414.github.io/visualizer/';

const say = (text, tabId) => { chrome.action.setBadgeText({ text, tabId }); setTimeout(() => chrome.action.setBadgeText({ text: '', tabId }).catch(() => {}), 4000); };

/* the visualizer's tab, opened if it is not there yet, and ready to listen */
async function visualizer(near) {
  const [there] = await chrome.tabs.query({ url: PAGE + '*' });
  if (there) return there;
  const made = await chrome.tabs.create({ url: PAGE, index: near.index + 1, windowId: near.windowId });
  await new Promise(done => { const on = (id, c) => { if (id === made.id && c.status === 'complete') { chrome.tabs.onUpdated.removeListener(on); done(); } }; chrome.tabs.onUpdated.addListener(on); setTimeout(done, 15000); });
  return made;
}

chrome.action.onClicked.addListener(async tab => {
  /* clicked on the visualizer itself: it has no music of its own to hand over */
  if ((tab.url || '').startsWith(PAGE)) { say('tab?', tab.id); chrome.tabs.sendMessage(tab.id, { say: 'click it on the tab the music is in, not here.' }).catch(() => {}); return; }
  try {
    const viz = await visualizer(tab);
    const id = await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id, consumerTabId: viz.id });
    await chrome.tabs.sendMessage(viz.id, { hear: id });
    await chrome.tabs.update(viz.id, { active: true });
    await chrome.windows.update(viz.windowId, { focused: true });
  } catch (e) { console.warn(e); say('!', tab.id); }
});
