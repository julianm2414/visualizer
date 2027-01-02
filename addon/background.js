/* you click the icon on the tab that is playing music. this hands that one tab's sound to the visualizer, and nothing else.
   the second address is the same page while it is being worked on, on this computer only */
const PAGES = ['https://julianm2414.github.io/visualizer/', 'http://localhost:8000/'];
const ours = url => PAGES.some(p => (url || '').startsWith(p));

const badge = (text, tabId) => { const put = t => chrome.action.setBadgeText({ text: t, tabId }).catch(() => {}); put(text); setTimeout(() => put(''), 4000); };
const tell = (tabId, m) => chrome.tabs.sendMessage(tabId, m);

/* do something to a tab, and wait until its page is ready */
async function loaded(start) {
  let id = null, done; const ready = new Set(), end = new Promise(r => done = r), on = (i, c) => { if (c.status === 'complete') { ready.add(i); if (i === id) done(); } };
  chrome.tabs.onUpdated.addListener(on); const t = setTimeout(done, 15000);
  try { const tab = await start(); id = tab.id; if (ready.has(id)) done(); await end; return await chrome.tabs.get(id); } finally { clearTimeout(t); chrome.tabs.onUpdated.removeListener(on); }
}

/* the visualizer's tab: the one used last, or a new one. one that was open before the add-on was added cannot hear it yet, so it is refreshed */
async function visualizer(near) {
  const [there] = (await chrome.tabs.query({ url: PAGES.map(p => p + '*') })).sort((a, b) => b.lastAccessed - a.lastAccessed);
  if (!there) return loaded(() => chrome.tabs.create({ url: PAGES[0], index: near.index + 1, windowId: near.windowId }));
  try { await tell(there.id, { ping: 1 }); return there; } catch (e) { return loaded(async () => { await chrome.tabs.reload(there.id); return there; }); }
}

chrome.action.onClicked.addListener(async tab => {
  /* clicked on the visualizer itself: it has no music of its own to hand over */
  if (ours(tab.url)) { badge('tab?', tab.id); tell(tab.id, { say: 'click it on the tab the music is in, not here.' }).catch(() => {}); return; }
  let viz = null;
  try {
    viz = await visualizer(tab);
    const show = async () => { await chrome.tabs.update(viz.id, { active: true }); await chrome.windows.update(viz.windowId, { focused: true }); };
    /* it already hears this tab: just go and look */
    if ((await chrome.tabCapture.getCapturedTabs()).some(c => c.tabId === tab.id && (c.status === 'active' || c.status === 'pending'))) return await show();
    /* the sound's ticket only lasts a few seconds, so it is asked for last */
    await show(); await tell(viz.id, { hear: await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id, consumerTabId: viz.id }) });
  } catch (e) { console.warn(e); badge('!', tab.id); if (viz) tell(viz.id, { say: 'chrome would not share that tab. try it on the tab with the music.' }).catch(() => {}); }
});
