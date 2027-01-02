// puts butterchurn and the swirls that passed into one file
global.window = global; const fs = require('fs'), all = JSON.parse(fs.readFileSync('/tmp/bc/all.json', 'utf8')); let res = []; for (const i of [0, 1]) res.push(...JSON.parse(fs.readFileSync('/tmp/bc/cure' + i + '.json', 'utf8')));
const pics = x => /sampler_(?!main|pw_main|fc_main|fw_main|pc_main|noise|blur|fw_noise|pw_noise)/.test(x.warp + x.comp), why = r => r.err ? 'broken' : pics(all[r.k]) ? 'needs pictures' : r.flash > 1.6 ? 'flashes' : r.mean < .006 || r.lit < .06 ? 'black' : r.mean > .42 ? 'too bright' : r.move < .0012 ? 'still' : ''; const ok = {}, no = {}; for (const r of res) { const w = why(r); if (w) (no[w] = no[w] || []).push(r.k); else ok[r.k] = all[r.k]; }
console.log('kept', Object.keys(ok).length, 'of', res.length, Object.fromEntries(Object.entries(no).map(([k, v]) => [k, v.length])));
const lic = fs.readFileSync('/tmp/bc/butterchurn-2.6.7/package/LICENSE', 'utf8').trim(), lib = fs.readFileSync('/tmp/bc/butterchurn-2.6.7/package/lib/butterchurn.min.js', 'utf8').replace(/\/\/# sourceMappingURL.*$/m, '');
fs.writeFileSync('milk.js', `/* Butterchurn 2.6.7 and butterchurn-presets 2.4.7, by Jordan Berg. https://github.com/jberg/butterchurn
A WebGL version of MilkDrop, which Ryan Geiss made for Winamp. Every swirl is by the person or people named in its title.
${lic} */
(function (module, exports, define) { ${lib}
}).call(window);
window.MILK = { make: (c, w, h, m) => { const B = window.butterchurn.default || window.butterchurn; return B.createVisualizer(null, c, { width: w, height: h, meshWidth: m, meshHeight: Math.round(m * .75), textureRatio: 1 }); }, presets: ${JSON.stringify(ok).replace(/<\/script/g, '<\\/script')} };
`); console.log((fs.statSync('milk.js').size / 1e6).toFixed(2), 'MB'); fs.writeFileSync('/tmp/bc/kept.json', JSON.stringify(Object.keys(ok)));
