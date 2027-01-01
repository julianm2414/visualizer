import os
d=os.path.dirname(os.path.abspath(__file__))
open(d+'/../index.html','w').write(''.join(open(d+'/'+n).read() for n in ['a_page.html','b_gpu.js','c_bodies.js','d_engine.js','core.js','e_ears.js','f_screen.js']))
