/* sits between the add-on and the visualizer page, and only passes two things along: which sound to open, or a line to show */
chrome.runtime.onMessage.addListener(m => { window.postMessage({ songCreatures: { hear: typeof m.hear === 'string' ? m.hear : null, say: typeof m.say === 'string' ? m.say : null } }, location.origin); });
