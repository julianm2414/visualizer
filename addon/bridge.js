/* sits between the add-on and the visualizer page, and only passes three things along: that it is here, which sound to open, or a line to show */
const pass = m => window.postMessage({ songCreatures: m }, location.origin);
chrome.runtime.onMessage.addListener(m => { if (typeof m.hear === 'string') pass({ hear: m.hear }); else if (typeof m.say === 'string') pass({ say: m.say }); });
document.addEventListener('DOMContentLoaded', () => pass({ here: true }));
