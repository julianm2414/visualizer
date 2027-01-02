import sys
s=sys.argv[1].rstrip('/')+'/'
def ed(f,*prs):
    t=open(s+f).read()
    for a,b in prs:
        assert t.count(a)==1,(f,t.count(a),a[:90]); t=t.replace(a,b)
    open(s+f,'w').write(t)
ed('e_ears.js',
 ("$('file').onclick =","""/* with the add-on, one click on the tab with the music hands its sound over. there is no box to fill in, and chrome puts no banner on the picture. chrome mutes that tab while it is being listened to, so this page plays it out loud instead */
async function given(id) { stopAll(); const me = run; try { audio(); const got = await navigator.mediaDevices.getUserMedia({ audio: { mandatory: { chromeMediaSource: 'tab', chromeMediaSourceId: id } } }); if (me !== run) { got.getTracks().forEach(t => t.stop()); return; } stream = got; if (!lag) { lag = ac.createDelay(1); lag.connect(an); } lag.delayTime.value = Math.max(0, -lead) / 1000; const n = ac.createMediaStreamSource(got); n.connect(lag); n.connect(ac.destination); src = 'desk'; srcAt = performance.now(); lines(); say('it hears that tab. press f to fill the screen.'); got.getTracks().forEach(x => { x.onended = () => { if (stream === got && src === 'desk') { stopAll(); wake(); say('that tab stopped. click the add-on on it again.'); } }; }); setTimeout(() => { if (stream === got && ac.state !== 'running') { wake(); say('click anywhere once, so chrome lets the sound through.'); } }, 700); } catch (e) { if (me === run) { lines(); wake(); say('that did not work. click the add-on on the music tab again.'); } } }
addEventListener('message', e => { const m = e.source === window && e.origin === location.origin && e.data && e.data.songCreatures; if (!m || !pc) return; if (m.hear) given(String(m.hear)); else if (m.say) { wake(); say(String(m.say).slice(0, 120)); } });
$('file').onclick ="""),
)
