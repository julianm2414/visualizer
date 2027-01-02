import os, base64
d = os.path.dirname(os.path.abspath(__file__))
font = base64.b64encode(open(d + '/anybody.woff2', 'rb').read()).decode()
page = ''.join(open(d + '/' + n).read() for n in ['a_page.html', 'b_gpu.js', 'c_bodies.js', 'd_engine.js', 'core.js', 'e_ears.js', 'e2_milk.js', 'f_screen.js'])
open(d + '/../index.html', 'w').write(page.replace('__FONT__', font))
