/* Where this page lives once it is online. Spotify only sends people back to this exact address. */
const CLIENT = 'b0e0137cf33449d8a7012214de5aac49', HOME = 'https://julianm2414.github.io/visualizer/';
const $ = i => document.getElementById(i), say = t => { saidAt = performance.now(); $('say').textContent = t; }; let saidAt = 0;
const store = { get(k) { try { return localStorage.getItem('viz-' + k); } catch (e) { return null; } }, set(k, v) { try { v === null ? localStorage.removeItem('viz-' + k) : localStorage.setItem('viz-' + k, v); } catch (e) {} } };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), TAU = Math.PI * 2;

/* ================= drawing set-up ================= */
const cv = $('c'), gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
if (!gl) { say('This browser cannot draw it. Try Safari or Chrome.'); return; }
const HF = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')); gl.getExtension('OES_texture_half_float_linear');
const V = '#version 300 es\nprecision highp float;precision highp sampler2D;\n', NOISE = 'float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\nfloat vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}\n';
function prog(vs, fs, attrs, feed) { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, V + s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) console.error('shader', gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  (attrs || []).forEach((n, i) => gl.bindAttribLocation(p, i, n)); if (feed) gl.transformFeedbackVaryings(p, feed, gl.INTERLEAVED_ATTRIBS); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error('link', gl.getProgramInfoLog(p));
  const loc = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); loc[a.name.replace('[0]', '')] = [gl.getUniformLocation(p, a.name), a.type, a.size]; }
  /* set(values): numbers, arrays and textures all go in through here */
  const set = o => { gl.useProgram(p); let unit = 0; for (const k in o) { const l = loc[k], x = o[k]; if (!l) continue; switch (l[1]) { case gl.FLOAT: l[2] > 1 ? gl.uniform1fv(l[0], x) : gl.uniform1f(l[0], x); break; case gl.FLOAT_VEC2: gl.uniform2fv(l[0], x); break; case gl.FLOAT_VEC3: gl.uniform3fv(l[0], x); break; case gl.FLOAT_VEC4: gl.uniform4fv(l[0], x); break; case gl.FLOAT_MAT3: gl.uniformMatrix3fv(l[0], false, x); break; case gl.SAMPLER_2D: gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, x.t); gl.uniform1i(l[0], unit++); } } };
  return { p, set }; }
const FULL = 'out vec2 v;void main(){vec2 q=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));v=q;gl_Position=vec4(q*2.-1.,0,1);}';
const FLOW = 'vec3 flow(vec3 p,float T){return vec3(sin(p.y*2.1+T*.6)+cos(p.z*1.7-T*.4),sin(p.z*2.3+T*.5)+cos(p.x*1.9+T*.3),sin(p.x*2.2-T*.45)+cos(p.y*1.6+T*.55))*.5;}\n';

/* ---- physics. every particle has a place and a speed, and the graphics chip pushes all of them around each frame.
   body: a spring pulls each one home. sand: it slides to the quiet lines of a ringing plate. magnets: it streams out of moving taps and bends around moving magnets. ---- */
const SIM = prog(`in vec3 iP,iV,iC,aB,cB;in vec4 aR;out vec3 oP,oV,oC;
uniform float dt,T,bass,mid,kick,wave,burst,grip,sand,mag,me,share,size,touch,life,wob,snare,twist;uniform vec3 plate,cam,lift,seat,c1,c2,c3;uniform vec2 ps,meA,asp;uniform float mex;uniform vec4 mg[4];uniform mat3 rot;uniform sampler2D fl,meT;
${FLOW}float chl(vec2 q){const float a=3.14159;return cos(plate.x*a*q.x)*cos(plate.y*a*q.y)+plate.z*cos(plate.y*a*q.x)*cos(plate.x*a*q.y);}
vec3 tapAt(float i,float t){float a=i*2.0944+t*(.31+.07*i),b=t*(.23+.05*i)+i*1.7;return vec3(cos(a)*cos(b),sin(b),sin(a)*cos(b))*(1.25+.25*sin(t*.4+i));}
float hh(float n){return fract(sin(n)*43758.5453);}
void main(){vec3 p=iP,v=iV,a=vec3(0.),cc=cB;float solo=step(fract(aR.z*31.7),share),S=sand*solo,G=mag*solo,M=me*solo,body=clamp(1.-S-G-M,0.,1.),g=smoothstep(aR.w*.55,aR.w*.55+.45,grip),aura=step(.94,aR.y),dust=step(.955,aR.z);
 /* the body holds its shape tightly. only the loose cloud around it (aura and dust) gets thrown about by the music */
 if(body>.01){vec3 home=aB*size+seat,q=p-seat;float r=length(q)+1e-4,na=mix(.14,.55+mid*2.4,max(aura,dust))*wob;vec3 n=q/r,f=flow(p*1.3+aR.xyz*1.5,T);
  a+=body*((home-p)*mix(.8,72.,g)*(1.-.94*dust)-v*mix(1.1,11.,g)*(1.-.72*dust)+f*(3.4*(1.-g)*wob+na+dust*1.6)+flow(p*3.2+f,T*1.7)*na+cross(vec3(0.,1.,0.),q)*mid*1.5*max(aura,dust)+n*exp(-pow(abs(r-wave)*4.,2.))*kick*(1.+52.*aura*aR.y+34.*dust)+cross(vec3(0.,1.,0.),q)*(sin(q.y*2.6)*30.+9.)*snare*twist*(.04+aura*.9+dust*.6));}
 if(S>.01){vec2 q=p.xz/ps;float e=.01,s=chl(q);vec2 gr=vec2(chl(q+vec2(e,0.)),chl(q+vec2(0.,e)))-s;gr=gr/e;gr=s*gr/(dot(gr,gr)+2.5);vec2 hm=(aR.xy*2.-1.)*ps;float q1=hh(aR.x*91.7+aR.w*17.3+fract(T)*7.1),q2=hh(aR.y*73.1+aR.z*29.3+fract(T)*5.3);
  vec2 sh=(vec2(q1,q2)-.5)*min(abs(s),.8)*(10.+46.*bass+80.*kick);vec2 wall=-sign(q)*max(abs(q)-1.,0.)*60.;
  a+=S*vec3(-gr.x*ps.x*(58.+40.*bass)+sh.x+wall.x+(hm.x-p.x)*.45-v.x*8.,(s*(.05+.30*bass+.35*kick)*(.4+aR.z)-p.y)*90.-v.y*13.,-gr.y*ps.y*(58.+40.*bass)+sh.y+wall.y+(hm.y-p.z)*.45-v.z*8.);cc=mix(cc,mix(c1,c2,smoothstep(.25,.75,aR.x*.5+.25*(p.z/ps.y+1.)))*(aR.y>.9?1.9:1.),S);}
 if(G>.01){float r=length(p)+1e-4;for(int i=0;i<4;i++){vec3 d=mg[i].xyz-p;float r2=dot(d,d)+.06;a+=G*(d*mg[i].w*(.55+.5*bass)/(r2*sqrt(r2))+cross(v,normalize(mg[i].xyz+1e-3))*mg[i].w*1.1/(r2+.3));}
  a+=G*(-v*.42-p/r*max(r-1.9,0.)*9.+flow(p*.9,T*.7)*.25+p/r*exp(-pow(abs(r-wave)*4.,2.))*kick*(7.+40.*aR.y*aR.y));if(aR.z>.95){int k=int(aR.x*4.);vec3 o=normalize(aR.yxw-.5+1e-3),h=mg[k].xyz+o*(.075+.06*kick)*(1.3+mg[k].w*.4);a=mix(a,(h-p)*160.-v*18.,G);}
  float i=floor(aR.x*6.);vec3 k=i<2.?c1:i<4.?c2:c3;cc=mix(cc,aR.z>.95?mix(k,vec3(1.),.6)*1.6:k,G);}
 /* you, in front of the camera. each of these particles looks for a place where you are moving and goes there */
 if(M>.01){vec3 best=vec3(.5,.5,0.);float lum=0.;for(int j=0;j<9;j++){float t=floor(T*(.5+aR.w*.5)+aR.w*9.),q=float(j)*3.7;vec2 u=vec2(hh(aR.x*91.7+t*7.13+q),hh(aR.y*57.3+t*3.71+q*1.7));vec2 k=textureLod(meT,u,0.).rg;if(k.g>best.z){best=vec3(u,k.g);lum=k.r;}}
  float on=smoothstep(.12,.40,best.z);vec3 h=vec3((best.xy-.5)*2.*meA+vec2(mex,0.),(lum-.4)*.30+.1);v=mix(v,(h-p)*11.,M*on*(1.-exp(-dt*26.)));a+=M*((1.-on)*(vec3(0.,-1.1,0.)+flow(p*1.1,T*.5)*2.2-v*.9-p*.4))+M*normalize(p+1e-3)*kick*step(.9,aR.y)*aR.x*60.;cc=mix(cc,mix(c2,c1,lum)*(.05+1.5*on*(.35+lum)),M);}
 a+=(aR.xyz-.5)*burst*95.*aR.w;
 /* the finger: whatever is moving in the liquid behind the glass drags the particles with it */
 vec3 w=rot*p+lift;float z=cam.z-w.z;if(z>.3){vec2 u=.5+(w.xy-cam.xy)*1.075/asp/z;vec2 k=textureLod(fl,u,0.).xy;a+=(vec3(k,0.)*rot)*touch*(1.-.93*M)*z*(1.4+3.*max(aura,dust));}
 v+=clamp(a,-190.,190.)*dt;float sp=length(v);v*=min(1.,mix(8.,26.,1.-wob)/(sp+1e-4));p+=v*dt;
 if(G>.5){float ph=fract(T/life+aR.w),pp=fract((T-dt)/life+aR.w);if(ph<pp&&aR.z<=.95){float i=floor(aR.x*6.);vec3 c=tapAt(i,T),c2=tapAt(i,T-.02);p=c+(aR.xyz-.5)*.05*(.4+aR.y);v=(c-c2)*50.+cross(c,vec3(.3,1.,.2))*.35;}}
 if(!(dot(p,p)<900.)){p=aB*.5;v=vec3(0.);}
 oP=p;oV=v;oC=mix(iC,cc,1.-exp(-dt*(.4+2.4*g+M*6.)));gl_Position=vec4(0.);}`, 'out vec4 o;void main(){o=vec4(0.);}', ['iP', 'iV', 'iC', 'aB', 'cB', 'aR'], ['oP', 'oV', 'oC']);

/* ---- the particles, drawn. each one also writes down how it is moving, for the datamosh and for the liquid ---- */
/* every kind of creature has its own way of dancing. it bends and flaps and breathes as one body, so you never lose what it is.
   kinds: 0 flower-ball 1 knot 2 galaxy 3 nautilus 4 jellyfish 5 moth 6 tree 7 city 8 manta 9 octopus 10 serpent 11 phoenix 12 lotus 13 helix 14 eye 15 egg
   m: voice, how high the voice is, beat, kick.  q: where we are between two beats, sway, bass, snare (with a side) */
const POSE = `uniform float unit;vec3 pose(vec3 p,float kd,vec4 m,vec4 q,float t){float pu=m.z,k=m.w,sg=m.x,bs=q.z,sn=q.w,fl=.5+.5*cos(q.x*6.28318),s=p.x<0.?-1.:1.,ax=abs(p.x),r;
 if(kd<.5){float h=smoothstep(-1.,1.1,p.y);p.xz*=1.+h*(.20*sg+.13*pu);p*=1.+.05*bs;}
 else if(kd<1.5){float a=atan(p.y,p.x);p*=1.+.11*(.25+bs+.5*pu)*sin(a*2.-t*3.);}
 else if(kd<2.5){r=length(p.xz);float a=(.20*pu+.28*bs)*(1.5-r),c=cos(a),d=sin(a);p.xz=mat2(c,-d,d,c)*p.xz;p.y+=.09*(.3+bs)*sin(r*7.-t*3.4);}
 else if(kd<3.5){r=length(p.xy);float a=.16*sg*r+.10*pu,c=cos(a),d=sin(a);p.xy=mat2(c,-d,d,c)*p.xy;p.z*=1.+.5*bs;p*=1.+.05*pu;}
 else if(kd<4.5){float b=smoothstep(.15,.45,p.y),tn=clamp(.45-p.y,0.,1.8);p.xz*=1.+b*(.13-.24*fl)*smoothstep(1.1,.3,p.y)*(.5+.5*bs+.4*pu);p.y+=.10*(1.-fl)+b*.05*fl;p.xz+=vec2(sin(tn*3.6-t*2.3+p.z*3.),cos(tn*3.1-t*1.9+p.x*3.))*tn*(.05+.09*bs+.05*sg);}
 else if(kd<5.5){float w=smoothstep(.03,.14,ax),a=w*(-.15+.85*fl*(.55+.45*min(1.,bs+pu+.3))),c=cos(a),d=sin(a);p=vec3(s*(ax*c),p.y+.05*(1.-fl),p.z+ax*d);}
 else if(kd<6.5){float h=max(p.y+.62,0.);p.x+=(q.y*.07+.04*sin(t*.9+p.y*1.7))*h*h*.75;p.z+=.05*sin(t*.7+p.x*2.)*h*h;p*=1.+.04*pu*smoothstep(.1,.9,h);}
 else if(kd<7.5){float e=textureLod(ear,vec2(clamp(fract(sin(dot(floor(p.xz/max(unit,.01)/.30+vec2(4.5,1.5)),vec2(12.99,78.2)))*437.5),.03,.97),.25),0.).r;p.y=-.62+(p.y+.62)*(.62+.62*e+.10*pu);}
 else if(kd<8.5){float d=.62*(fl-.5)*(.55+.45*min(1.,bs+pu))*pow(ax,1.5)-.20*ax*ax*sin(q.x*6.28318+1.2);p.y+=d*.58+.06*(1.-fl);p.z-=d*.81;p.x*=1.-.16*ax*abs(fl-.5)*2.;p.x+=.10*sin(t*1.7+p.y*3.)*smoothstep(-.25,-1.2,p.y);}
 else if(kd<9.5){float d=clamp((.12-p.y),0.,1.2),R=length(p.xz)+1e-4,o=smoothstep(.2,.9,R);p.xz*=1.+o*(.20*fl-.12)*(.5+bs);p.y+=o*(.16*fl*(.4+bs)+.07*sin(R*6.-t*2.6+atan(p.z,p.x)*2.))+.07*(1.-fl);if(p.y>.3)p.xz*=1.+.10*sg+.07*pu;}
 else if(kd<10.5){float h=(1.15-p.y)*.5;p.x+=.17*(.35+bs)*sin(h*6.5-t*2.6)*smoothstep(.05,.5,h)+q.y*.13*(1.-h);p.z+=.13*(.35+bs)*cos(h*5.3-t*2.1)*smoothstep(.05,.5,h)+.20*pu*smoothstep(.22,.0,h);p.y+=.05*pu;}
 else if(kd<11.5){float w=smoothstep(.07,.22,ax),a=w*(-.35+1.15*fl*(.5+.5*min(1.,bs+pu+.25)));p.y+=ax*(.62*(.5-fl))*w*.9+.07*fl;p.z+=ax*sin(a)*.55*w;p.x=s*ax*(1.-.12*fl*w);p.x+=.07*sin(t*1.8+p.y*4.)*smoothstep(-.2,-1.1,p.y);}
 else if(kd<12.5){r=length(p.xz);float o=clamp(.30+.55*sg+.45*pu+.25*bs,0.,1.2),h=p.y+.38;float a=mix(-.55,.16,o)*smoothstep(.08,.35,r),c=cos(a),d=sin(a);vec2 u=vec2(r*c+h*d,-r*d+h*c);p=vec3(p.xz/max(r,1e-4)*max(u.x,.005),u.y-.38).xzy;}
 else if(kd<13.5){float a=t*.5+p.y*(.5*sin(t*.5)+.7*bs)+k*.5,c=cos(a),d=sin(a);p.xz=mat2(c,-d,d,c)*p.xz*(1.+.12*pu);}
 else if(kd<14.5){r=length(p.xy);float o=.20*(bs-.3)+.08*pu;p.xy*=1.+o*smoothstep(.60,.15,r)/max(r,.16)*.5;p.x+=(.10*sin(t*.6)+.07*q.y)*smoothstep(.72,.55,r);p.y=mix(p.y*(1.+.06*sg),min(p.y,.02)*.5-.20*(1.-p.x*p.x*.5),.88*min(1.,abs(sn)*1.3)*step(-.9,p.y));}
 else{p.x+=.10*sin(q.x*6.28318)*(p.y+1.)*.5;p*=1.+.04*fl;}
 /* everyone: a squash on the beat, a stretch on the kick, a lean, and a twist on the snare */
 float st=abs(kd-7.)<.5?.12:abs(kd-6.)<.5?.5:1.;p.y*=1.-.045*pu+.07*k*st;p.xz*=1.+.035*pu*st;p.x+=q.y*.055*(p.y+1.)*st;float a=sn*.38*p.y*st,c=cos(a),d=sin(a);p.xz=mat2(c,-d,d,c)*p.xz;return p;}
`;
const DOT = prog(`in vec3 iP,iV,iC;in vec4 aR,aN;uniform float dt,T,high,kick,dpr,focus,fast,react,sand,mag,me,share,hat,hseed,wave,pass,lake,wy,solid,twoS,band,crk,rare,kd,fog;uniform vec4 mv1,mv2,mq1,mq2,ctr[4],gc[32],drv;uniform float gard;uniform vec2 asp;uniform mat3 rs,rc,rotP;uniform vec3 cam,camP,lift,liftP,seat,key,kcol,rcol,kcl1,kcl2;uniform sampler2D ear;out vec4 col;out vec3 mv;
${POSE}vec2 scr(vec3 p,vec3 c,out float z){z=c.z-p.z;return (p.xy-c.xy)*2.15/asp/max(z,.05);}
/* details go into light on the skin, and into the loose cloud. low notes live at the bottom of the body and high ones at the top */
vec3 dance(vec3 p,float row,vec4 m,vec4 q,float t,float body,float aura,out float lit){vec3 o=seat;float kk=kd,sc=1.;if(band>.5){int i=gl_VertexID&3;o+=ctr[i].xyz;kk=ctr[i].w;sc=band;float d=drv[i];m=i==0?vec4(0.,m.y,d,d*.9):i==1?vec4(0.,m.y,m.z*.4,d):i==2?vec4(d,m.y,m.z*.3,0.):vec4(0.,m.y,m.z*.2,d*.5);q.z=d;q.w*=i==1?1.6:.3;}
 if(gard>.5){vec4 g=gc[gl_VertexID&31];o=vec3(g.x,1.02*g.z-.6,g.y);kk=g.w;sc=g.z;float b=fract(g.x*3.7+g.y*5.3);q.x=fract(q.x+b*.12);q.y*=b>.5?1.:-1.;}else if(kk<-.5){vec2 e=textureLod(ear,vec2(fract(aR.w*7.3),row),0.).rg;lit=e.r*.9+e.g*.8*step(.6,aR.y)+m.x*.3;float h=max(p.y+.6,0.);return p+vec3(q.y*.05*h+.03*sin(t*1.3+p.x*2.)*h,-.05*m.z*h,.03*cos(t*1.1+p.z*2.)*h);}
 vec3 l=(p-o)/sc;float r=length(l)+1e-4,u=clamp(atan(length(l.xz)+.02,-l.y)/3.14159+(aR.w-.5)*.07,.02,.98);u=mix(u,.03+.94*fract(aR.w*7.31),aura);vec2 e=textureLod(ear,vec2(u,row),0.).rg;float up=exp(-pow((l.y-mix(-.9,.95,m.y))*3.6,2.))*m.x,sp=aR.x*aR.x,rg=exp(-pow((r-wave*.85)*6.,2.))*m.w;lit=e.r*.75+e.g*1.3*step(.5,aR.y)+up*1.9+rg*1.5;float ex=step(.5,aN.w);if(ex>.5){float a=t*.35,c=cos(a),d=sin(a);l.xz=mat2(c,-d,d,c)*l.xz;l*=1.+.05*m.z;}
 vec3 w=mix(l,pose(l,kk,m,q,t),body*react*(1.-ex))+l/r*react*(e.r*e.r*(.03+.52*sp*aura)+e.g*(.02+.40*aR.y*aura)+up*(.03+.35*sp*aura));return w*sc+o;}
/* silk: three sheets of light, creased over and over on themselves. wherever the cloth folds, the points pile up and it turns into a bright thread. it falls into a new shape on every kick */
uniform float silk,crease;
vec3 cloth(vec4 r,float t,float f,out float u,out float s){s=floor(fract(r.z*7.31)*3.);u=r.x*2.-1.;float v=(r.w>.45?(floor(r.y*64.)+.5)/64.:r.y)*2.-1.;vec3 q=vec3(u*1.75,v*.80*(1.-.55*u*(s-1.)),0.);float a=s*2.09+f*.9,b=s*1.3-f*.6,c=cos(a),d=sin(a);q.xy=mat2(c,d,-d,c)*q.xy;c=cos(b);d=sin(b);q.xz=mat2(c,d,-d,c)*q.xz;
 q+=.42*sin(q.yzx*1.5+vec3(f*1.9+s,f*1.3,f*2.3)+t*.23);q+=.23*sin(q.yzx*3.1+vec3(f*1.1,f*2.1+s*2.,f*.7)-t*.31);q+=.12*sin(q.yzx*6.3+vec3(f*2.7,f,f*1.7+s)+t*.47);q+=.055*sin(q.yzx*12.7+vec3(f,f*3.1,f*2.2)-t*.6);return q*1.06;}
vec3 hue(float h){return .55+.45*cos(6.28318*(h+vec3(0.,.33,.67)));}
void main(){float cl=step(fract(aR.z*31.7),share)*silk,solo=max(step(fract(aR.z*31.7),share)*max(sand,max(mag,me)),cl),body=1.-solo,aura=step(.94,aR.y)*body,dust=step(.955,aR.z),z,z2,lit,l2;vec3 w=rs*dance(iP,.25,mv1,mq1,T,body,aura,lit),w0=vec3(0.);float cu=0.,cs=0.;if(cl>.001){float e=textureLod(ear,vec2(clamp(abs(aR.x*2.-1.),.03,.97),.25),0.).r;vec3 q=cloth(aR,T,crease,cu,cs);w=mix(w,q*(1.+.10*mv1.z),cl);w0=cloth(aR,T-dt,crease-dt*(.25+3.2*kick),cu,cs)*(1.+.10*mv2.z);lit=mix(lit,e*1.5+.35*mv1.z,cl);}float under=step(w.y,wy)*lake;
 if(pass>.5){w.y=2.*wy-w.y;w.x+=(sin(w.y*34.+T*3.1+w.x*6.)*.020+sin(w.y*13.-T*2.)*.022)*(1.+kick*2.)*(wy-w.y+.15);}
 vec3 p=rc*w+lift,b=pass>.5?p:rotP*dance(iP-iV*dt,.75,mv2,mq2,T-dt,body,aura,l2)+liftP;if(pass<.5&&cl>.5)b=rc*w0+liftP;vec2 a=scr(p,cam,z),o=scr(b,camP,z2);gl_Position=(z<.3||under>.5)?vec4(9.,9.,0.,1.):vec4(a,0.,1.);
 float spark=step(.94,fract(aR.z*13.7+hseed)),base=(1.0+aR.x*aR.x*mix(1.9,2.6,aura))*(1.+high*aR.y*.8)*(1.+.75*gard*(1.-.6*aura))*dpr*2.1/max(z,.3)*(1.+hat*1.1*spark*max(aura,.5)+.08*lit),coc=min(abs(z-focus)*2.*dpr/max(z,.5),mix(9.,3.,gard)*dpr)*step(mix(.8,.9,gard),aR.y),sz=clamp(base+coc,1.,34.*dpr);gl_PointSize=sz;
 float dim=clamp(base*base/(sz*sz),.012,1.),s=length(iV);
 /* lit like a sculpture: one lamp, a coloured edge, and the far side falls into shadow */
 vec3 N=rc*(rs*normalize(aN.xyz+1e-4));float nz=mix(N.z,abs(N.z),twoS),df=max(mix(dot(N,key),abs(dot(N,key)),twoS),0.),rm=pow(1.-min(1.,abs(N.z)),2.6),hl=pow(max(dot(N,normalize(key+vec3(0.,0.,1.))),0.),22.),bk=smoothstep(-.45,.10,nz),L=solid*body*(1.-max(aura,dust));
 vec3 c=iC;if(cl>.001)c=mix(c,mix(mix(kcl1,kcl2,.5+.5*sin(cu*2.3+cs*2.1+crease*.6)),vec3(.85,.92,1.),cs>1.5?.72:.16)*(.30+.25*(1.-abs(cu))),cl);c=mix(c,hue(dot(N,vec3(.45,.6,.3))*.9+w.y*.35+T*.07)*(.35+length(iC)*.75),rare*body);vec3 lc=c*(.16+1.25*df*kcol)*mix(.10,1.,bk)+rcol*rm*(.30+.45*mv1.z)*mix(.3,1.,bk)+(c*.5+.5)*hl*.75;
 vec3 un=c*clamp((p.z-lift.z+1.7)/2.6,.1,1.);c=mix(un,lc,L);
 float cr=crk>.01?(1.-smoothstep(.0,.13,abs(sin(w.x*6.+sin(w.y*9.)*1.7+w.z*2.)*sin(w.y*7.+sin(w.x*8.)*1.6))))*(1.-smoothstep(crk*1.25-.2,crk*1.25,abs(w.y-.1)*1.1))*crk*7.:0.;
 col=vec4(c*(.48+lit*.72+hat*(3.5*spark*max(aura,.45))+high*step(.95,aR.y)*1.5+min(s*.2,.9)*max(solo*(1.-me)*(1.-silk),aura*.5)*(1.+fast*1.5)+cr+rare*step(.975,fract(aR.w*57.+T*.35))*5.)*mix(1.,dim*2.2,step(.5,coc))*(1.-.80*aura*smoothstep(.55,.0,length(iP-w)*.5+hat*.5))*exp(-max(z-3.,0.)*fog)*mix(1.,smoothstep(.9,2.1,z),gard)*mix(1.,1.5/(1.+s*s*1.5),me*solo),1.);if(pass>.5)col.rgb*=.34*exp((w.y-wy)*1.1);mv=vec3((a-o)*.5,1.)*(1.-pass);}`,
`layout(location=0) out vec4 o;layout(location=1) out vec4 v;in vec4 col;in vec3 mv;uniform float gain;void main(){vec2 d=gl_PointCoord-.5;float a=smoothstep(.5,.1,length(d));o=vec4(col.rgb*a*gain,0.);v=vec4(mv.xy*a,0.,a*mv.z);}`, ['iP', 'iV', 'iC', 'aR', 'aN']);

/* ---- the shore: black water to the horizon, weather above it, and lights in the sky that are the sound itself ---- */
const SHORE = prog(FULL, NOISE + `in vec2 v;out vec4 o;uniform sampler2D ear;uniform float T,amt,wy,bass,mid,kick,wave,storm,bolt,stars,aur,sing;uniform vec2 asp;uniform vec3 cam,lift,c1,c2,c3;uniform mat3 rc;
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
vec3 sky(vec3 d){float h=max(d.y,0.),az=atan(d.x,-d.z);vec3 c=mix(mix(c2,c1,.35)*.17,mix(c1,c2,.6)*.012,pow(min(1.,h*1.7),.55));
 float ma=min(.50,.27*asp.x);vec3 md=normalize(vec3(sin(ma),.115+.16*asp.y,-cos(ma)));float moon=length(d-md);vec2 mq=vec2(az-ma,d.y-md.y)*13.;c+=mix(c3,vec3(1.),.5)*(smoothstep(.118,.110,moon)*(.34+.50*smoothstep(.25,.8,vn(mq*1.1+3.)*.65+vn(mq*2.7)*.35))*sqrt(max(0.,1.-moon*moon*60.))+.09*exp(-moon*6.)*(1.+bass));
 vec2 q=d.xz/(d.y+.12);float cl=fbm(q*.55+vec2(T*.02,T*.006)),cm=smoothstep(.62-.30*storm,.95-.2*storm,cl);
 vec2 s=vec2(az*42.,d.y*42.);float st=h1(floor(s)),sd=length(fract(s)-.5-(vec2(h1(floor(s)+3.1),h1(floor(s)+7.7))-.5)*.7);c+=step(.93,st)*exp(-sd*sd*160.)*stars*(.45+.55*sin(T*2.5+st*80.))*smoothstep(.0,.15,d.y);
 if(aur>.01)for(int i=0;i<3;i++){float f=float(i),x=az*(1.1+.25*f)+.35*sin(az*2.3+T*.13+f*2.)+.16*sin(az*6.-T*.21+f),e=textureLod(ear,vec2(clamp(abs(fract(x*.33+.5+f*.21)*2.-1.),.02,.98),.25),0.).r,b=.16+.10*f+.05*sin(az*3.+T*.2+f*1.7),k=(d.y-b)*(2.1+.5*f),ray=.55+.45*vn(vec2(x*26.,T*.5+f*9.));c+=aur*mix(mix(c1,c2,clamp(k,0.,1.)),c3,f*.4)*ray*smoothstep(-.02,.05,k)*exp(-max(k,0.)*3.)*(.07+.85*e*e)*(.8+.5*sing);}
 c=mix(c,mix(c1,c2,.5)*(.035+.14*cl*cl)+bolt*mix(vec3(1.),c1,.35)*(.10+.5*cl*cl),cm*(.35+.6*storm));return c;}
void main(){vec2 p=(v*2.-1.)*asp;vec3 d=normalize(vec3(p,-2.15))*rc,e=(cam-lift)*rc,c;float hz=exp(-abs(d.y)*9.);
 if(d.y>=0.)c=sky(d);else{float t=(wy-e.y)/min(d.y,-1e-4);vec3 h=e+d*t;float near=exp(-t*.13),r=length(h.xz);vec2 q=h.xz*2.2;float n1=vn(q*1.3+vec2(T*.35,-T*.22))+.5*vn(q*3.1-vec2(T*.5,T*.3)),n2=vn(q*1.3+7.7-vec2(T*.27,T*.31))+.5*vn(q*3.1+3.3+vec2(T*.4,-T*.45));
  float rw=(r-wave*1.5)*5.,ring=exp(-rw*rw)*kick*exp(-r*.25),rip=sin(r*13.-T*5.)*exp(-r*.75)*(.25+bass);vec3 n=normalize(vec3((n1-.75)*.17*near+(h.x/max(r,.1))*(rip*.06-ring*.35),1.,(n2-.75)*.17*near+(h.z/max(r,.1))*(rip*.06-ring*.35)));
  vec3 f=reflect(d,n);f.y=abs(f.y)+.005;float fr=.05+.95*pow(1.-max(dot(-d,n),0.),4.);c=sky(normalize(f))*fr*.95+mix(c1,c2,.5)*(.006+.10*ring+.035*exp(-r*1.1)*(.5+bass));c*=mix(.55,1.,near);}
 c+=mix(c2,c1,.4)*hz*(.10+.07*bass)*(1.+storm*.4);
 if(storm>.25){vec2 q=vec2(p.x*34.+p.y*4.,p.y*1.6+T*3.4);float s=h1(vec2(floor(q.x),floor(q.y+h1(vec2(floor(q.x),3.))*7.)));c+=step(.955,s)*smoothstep(.5,.1,abs(fract(q.x)-.5))*.05*(storm-.25)*mix(vec3(1.),c1,.5);}
 o=vec4(c*amt,1.);}`);
/* ---- rays: a burst of lines behind the creature, each one holding its own slice of the sound, and a star in the middle that opens on the kick. the trails stretch it out past the edge of the screen ---- */
const BURST = prog(FULL, `in vec2 v;layout(location=0) out vec4 o;layout(location=1) out vec4 w;uniform sampler2D ear;uniform float T,amt,bass,mid,kick,snare,sing,spin,wave,n;uniform vec2 asp,mid_;uniform vec3 c1,c2,c3;
vec3 turn(vec3 c,float a){vec3 k=vec3(.57735);float s=sin(a),d=cos(a);return max(c*d+cross(k,c)*s+k*dot(k,c)*(1.-d),0.);}
void main(){vec2 p=(v*2.-1.)*asp-mid_;float r=length(p)+1e-4,a=atan(p.x,p.y)+spin,ab=abs(atan(p.x,p.y))/3.14159;vec2 e=textureLod(ear,vec2(.04+.92*ab,.25),0.).rg;
 float q=a*n/6.28318,id=floor(q),f=abs(fract(q)-.5),wd=.006*n/max(r,.25),ln=smoothstep(wd*2.2,wd*.4,f),eb=textureLod(ear,vec2(fract(id*.381+.13),.25),0.).r;ln*=(.10+1.5*eb*eb)*smoothstep(.45,.8,r)*smoothstep(1.,.3,r-.9-1.6*eb);
 float st=pow(abs(sin(2.*(a-spin*2.))),.55),R=(.50+.34*kick+.16*bass)*mix(1.22,.66,st)+.22*e.r*e.r+.05*sin(a*12.+T*2.)*mid,d=abs(r-R),rim=exp(-d*46.)*(.35+.9*e.r)+exp(-d*9.)*.10,rg=exp(-abs(r-.5-wave*1.3)*22.)*kick*.7;
 vec3 h1=turn(c1,T*.35+ab*1.6),h2=turn(c2,-T*.27+id*.9),h3=turn(c3,r*1.5-T*.5),c=h2*ln*1.25+h1*rim*1.1+h3*rg+mix(h1,vec3(1.),.4)*exp(-r*r*5.)*(.05+.16*bass+.22*kick);
 o=vec4(c*amt,0.);w=vec4(0.);}`);
/* ---- the room: bare walls in the dark, and the song is the only light in it. the kick slides a slab of light over the floor, the snare hits a side wall, the hats run along the ceiling, and the voice glows through the far wall ---- */
const ROOM = prog(FULL, NOISE + `in vec2 v;out vec4 o;uniform sampler2D ear;uniform float T,amt,bass,mid,kick,snare,hat,sing,tone,pulse,wy,side;uniform vec2 asp;uniform vec3 cam,lift,c1,c2,c3;uniform mat3 rc;
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
void main(){vec2 p=(v*2.-1.)*asp;vec3 d=normalize(vec3(p,-2.15))*rc,e=(cam-lift)*rc,hi=vec3(2.75,1.85,9.),lo=vec3(-2.75,wy,-2.3);vec3 t3=(mix(lo,hi,step(0.,d))-e)/(d+sign(d)*1e-5+1e-6);float t=min(t3.x,min(t3.y,t3.z));vec3 h=e+d*t,q=(h-lo)/(hi-lo);vec3 c=vec3(0.),w=mix(vec3(1.,.97,.93),c1,.42),cool=mix(vec3(.9,.95,1.),c2,.55);float g;
 if(t==t3.z){g=.55+.75*fbm(h.xy*vec2(2.,7.))+.25*vn(h.xy*60.);vec2 k=(h.xy-vec2(0.,mix(-.5,.8,tone)))*vec2(.62,1.2);c+=mix(w,c3,.35)*g*(exp(-dot(k,k)*1.5)*(.05+.95*sing)+.030*(1.+mid));float sm=abs(fract(h.x*.55+.5)-.5)/.55;c+=cool*g*exp(-sm*46.)*(.05+.55*textureLod(ear,vec2(abs(floor(h.x*.55+.5))*.22+.08,.25),0.).r);c+=w*exp(-abs(h.y-.30)*70.)*(.05+.35*pulse);}
 else if(t==t3.y&&d.y<0.){g=.5+.7*fbm(h.xz*vec2(7.,1.6))+.3*vn(h.xz*50.);float ed=mix(-.05,1.05,kick),x=side>0.?q.x:1.-q.x,sl=smoothstep(ed+.015,ed-.015,x);c+=w*g*sl*(.06+.55*kick)*smoothstep(9.,2.,h.z+2.3)+w*exp(-abs(x-ed)*60.)*step(.03,kick)*1.3*kick;c+=cool*g*.02;}
 else if(t==t3.y){float n=floor(q.z*14.),k=textureLod(ear,vec2(fract(n*.37+.2)*.3+.66,.25),0.).r,s=abs(fract(q.z*14.)-.5);c+=cool*(smoothstep(.20,.05,s)*(.03+.9*k*k+.5*hat*step(.6,fract(n*.618+hat)))+.012)*(.6+.6*vn(h.xz*vec2(9.,30.)))*smoothstep(1.4,.9,abs(h.x));}
 else{float on=step(0.,d.x*side),z=(h.z+2.3)/3.4;g=.5+.8*fbm(h.zy*vec2(1.2,8.))+.3*vn(h.zy*55.);float sl=smoothstep(snare*1.25+.02,snare*1.25-.02,z);c+=mix(w,c2,.25)*g*on*sl*(.05+.9*snare)+w*on*exp(-abs(z-snare*1.25)*40.)*snare*1.1;c+=cool*g*.018;}
 /* light caught in the corners */vec3 m=min(q,1.-q)*(hi-lo);if(t==t3.z)m.z=9.;else if(t==t3.y)m.y=9.;else m.x=9.;m.z=h.z>4.?9.:m.z;float ed=min(m.x,min(m.y,m.z));c+=cool*exp(-ed*70.)*(.10+.60*pulse+.35*bass)+cool*exp(-ed*5.)*.035*(1.+2.*bass);
 c*=exp(-max(t-4.5,0.)*.22);o=vec4(c*amt,1.);}`);
/* ---- shafts of light coming out of the creature ---- */
const RAYS = prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D t;uniform vec2 at;void main(){vec2 d=(at-v)/22.;vec3 c=vec3(0.);vec2 u=v;float w=1.;for(int i=0;i<22;i++){u+=d*.82;vec3 k=texture(t,u).rgb;c+=max(k-.22,0.)*w;w*=.935;}o=vec4(c*.085,1.);}`);

/* ---- the line: the sound wave itself, as a ring, a horizon, a spiral, a knot, or a swinging-pendulum drawing ---- */
const LINE = prog(`in vec3 aA;uniform float kind,T,amp,dpr;uniform vec2 asp;uniform vec3 tint;uniform vec4 e1,e2;out vec4 col;out vec3 mv;void main(){float t=aA.x,w=aA.y*amp;vec2 p;float a=t*6.28318,cl=0.;
 if(kind<.5){cl=1.;p=vec2(cos(a+T*.15),sin(a+T*.15))*(.98+w*.55);}else if(kind<1.5){p=vec2(t*4.-2.,w*.8+.05*sin(t*9.+T));}else if(kind<2.5){p=vec2(cos(a*3.-T*.4),sin(a*3.-T*.4))*(.25+t*1.25+w*.3);}else if(kind<3.5){cl=1.;p=vec2(cos(a*2.),sin(a*2.))*(.75+.25*cos(a*3.+T*.3)+w*.5);}
 else{float n=1.+floor(e1.x*3.),m=2.+floor(e1.y*4.),b=a*(kind<4.5?7.:12.),d=exp(-t*1.1);p=vec2(sin(b*n*.5+T*.37)+sin(b*m*.503+T*.21),sin(b*m*.5+T*.29+e2.x*6.)+cos(b*n*.497-T*.17))*.62*d*(1.+w*.5);}
 gl_Position=vec4(p/asp*.78,0.,1.);gl_PointSize=(1.4+abs(w)*3.)*dpr;col=vec4(tint*(.3+abs(w)*2.)*(cl>.5?1.:smoothstep(0.,.04,t)*smoothstep(1.,.96,t)),1.);mv=vec3(0.);}`,
`layout(location=0) out vec4 o;layout(location=1) out vec4 v;in vec4 col;in vec3 mv;void main(){float a=smoothstep(.5,.0,length(gl_PointCoord-.5));o=vec4(col.rgb*a,0.);v=vec4(0.);}`, ['aA']);

/* ---- hills: the last few seconds of the sound, laid out as mountains going off into the distance ---- */
const ROWS = 100, COLS = 120;
const HILL = prog(`uniform sampler2D hist;uniform float head,part,rows,cols,bass;uniform vec2 asp;out float e,hgt,far,sx;void main(){float age=rows-1.-float(gl_InstanceID),c=float(gl_VertexID>>1)/(cols-1.),top=float(gl_VertexID&1),s=abs(c-.5)*2.;sx=c;
 float h=textureLod(hist,vec2(pow(s,.75)*.92+.03,(head-age-.5)/128.),0.).r;h=h*h*1.7*smoothstep(.02,.2,s)*smoothstep(-1.,5.,age)+.05*sin(c*40.+age*.3)*smoothstep(.1,.4,s);
 float z=.8+(age+part)*.088,x=(c-.5)*(5.+age*.11),y=mix(-2.2,-1.02+h,top);gl_Position=vec4(x*2.15/z/asp.x,y*2.15/z/asp.y+.06,0.,1.);e=top;hgt=h;far=age/rows;}`,
`layout(location=0) out vec4 o;layout(location=1) out vec4 v;in float e,hgt,far,sx;uniform vec3 c1,c2,bg;uniform float dpr,kick,gain;void main(){float d=(1.-e)/max(fwidth(e),1e-5),l=smoothstep(1.7*dpr,.2,d)+.22*exp(-d/(9.*dpr));vec3 t=mix(c1,c2,clamp(hgt*.9+abs(sx-.5)*.5,0.,1.));float f=1.-far;
 o=vec4((t*l*(.55+hgt*1.9+kick*.35)*f*f+bg*.35*(1.-f))*gain,1.)*min(1.,gain*1.4);v=vec4(0.);}`);

/* ---- the liquid. a small real fluid simulation that lives behind everything. the finger stirs it, the kicks push it, the creature drags it ---- */
const FV = prog(FULL, NOISE + `in vec2 v;out vec4 o;uniform sampler2D vel,mo;uniform float dt,T,mid,stir,real;uniform vec2 asp,mpx;uniform vec4 sp[6];uniform float sr[6];
void main(){vec2 p=(v*2.-1.)*asp,u=texture(vel,v).xy;u=texture(vel,v-u*dt/(2.*asp)).xy*exp(-dt*.75);
 vec4 m=(texture(mo,v)+texture(mo,v+mpx*vec2(3.,1.))+texture(mo,v+mpx*vec2(-2.,3.))+texture(mo,v+mpx*vec2(1.,-3.))+texture(mo,v+mpx*vec2(-3.,-2.)))*.2;if(real>.5&&m.w>.02){vec2 k=clamp(m.xy/m.w/max(dt,.008)*2.*asp,-5.,5.);u+=(k-u)*min(1.,m.w*stir*dt*5.);}
 float e=.05;vec2 q=p*1.7;float n0=vn(q+T*.2),nx=vn(q+vec2(e,0.)+T*.2),ny=vn(q+vec2(0.,e)+T*.2);u+=vec2(ny-n0,n0-nx)/e*(.25+1.6*mid)*dt;
 for(int i=0;i<6;i++){vec2 d=p-sp[i].xy;float g=exp(-dot(d,d)/.055);u+=g*(sp[i].zw+d*sr[i]*14.);}
 o=vec4(clamp(u,-9.,9.),0.,1.);}`);
const FD = prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D vel;uniform vec2 px;void main(){o=vec4(.5*(texture(vel,v+vec2(px.x,0.)).x-texture(vel,v-vec2(px.x,0.)).x+texture(vel,v+vec2(0.,px.y)).y-texture(vel,v-vec2(0.,px.y)).y),0.,0.,1.);}`);
const FJ = prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D pr,dv;uniform vec2 px;uniform float keep;void main(){o=vec4((keep*(texture(pr,v+vec2(px.x,0.)).x+texture(pr,v-vec2(px.x,0.)).x+texture(pr,v+vec2(0.,px.y)).x+texture(pr,v-vec2(0.,px.y)).x)-texture(dv,v).x)*.25,0.,0.,1.);}`);
const FS = prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D vel,pr;uniform vec2 px;void main(){vec2 g=.5*vec2(texture(pr,v+vec2(px.x,0.)).x-texture(pr,v-vec2(px.x,0.)).x,texture(pr,v+vec2(0.,px.y)).x-texture(pr,v-vec2(0.,px.y)).x);o=vec4(texture(vel,v).xy-g,0.,1.);}`);

/* ---- the world behind it ---- */
const WORLD = prog(FULL, NOISE + `in vec2 v;out vec4 o;uniform float wn,wh,wm,wv,wa,ws,wg,T,bass,mid,kick;uniform vec2 asp;uniform vec3 c1,c2,c3;uniform vec4 e1;
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
void main(){vec2 p=(v-.5)*2.*asp;vec3 c=vec3(0.);float r=length(p)+1e-4;
 if(wn>.01){vec2 q=p*(.55+.08*sin(T*.11));float ca=cos(T*.05),sa=sin(T*.05);q=mat2(ca,-sa,sa,ca)*q+vec2(.35,.2);float g=0.,k=.62+.12*e1.x+.03*sin(T*.13),l=1.;for(int i=0;i<7;i++){q=abs(q)/clamp(dot(q,q),.12,8.)-k;g+=exp(-(abs(q.x*q.y)*3.+.02)*6.)*l;l*=.82;}c+=wn*(mix(c1,c2,clamp(g*.35,0.,1.))*g*g*.045+c3*smoothstep(1.7,.0,r)*.05)*(.5+bass*.9);}
 if(wh>.01){float h=p.y+.1,sun=smoothstep(.62,.60,length(p-vec2(0.,.42)));sun*=1.-step(.5,fract((p.y-.42)*9.-T*.12))*smoothstep(.45,-.3,p.y);float cl=fbm(vec2(p.x*.9+T*.03,p.y*2.2-T*.02));c+=wh*(mix(c2,c1,clamp(h*.6+.5,0.,1.))*(.09+.16*cl)+mix(c1,c3,.35)*sun*(.42+.25*bass)+c2*exp(-abs(h)*5.)*.12);}
 if(wm>.01){vec2 b=floor(p*vec2(5.,16.)+vec2(0.,floor(T*3.)));float k=h1(b);c+=wm*(mix(c1,c3,k)*step(.86,k)*(.05+.35*kick)+c1*.035*(1.-v.y));}
 if(wv>.01){float f=fbm(p*1.1+vec2(T*.03,fbm(p*1.6-T*.04)*1.8)),ray=pow(max(0.,1.-abs(p.x*.9-p.y*.35+.3*sin(T*.07))),3.)*smoothstep(-1.6,1.5,p.y);c+=wv*(mix(c2,c1,f)*f*f*.20+c3*ray*(.05+.12*bass)*(.4+f));}
 if(wa>.01){float w=0.;for(int i=0;i<4;i++){float a=float(i)*1.5708*e1.y+e1.z*6.28;w+=sin(dot(p,vec2(cos(a),sin(a)))*(5.+e1.w*6.)+T*(.6+.2*float(i))+mid*2.);}w+=sin(r*(9.+4.*e1.x)-T*1.6-bass*3.);vec3 pl=mix(mix(c1,c2,.5+.5*sin(w*1.3)),c3,.5+.5*sin(w*.9+T*.4));c+=wa*pl*pow(.5+.5*cos(w*1.7),5.)*(.10+.20*bass);}
 if(ws>.01)c+=ws*mix(c2,c1,.5+.5*p.y)*exp(-r*r*.9)*(.05+.10*bass+.10*kick);
 if(wg>.01){vec2 q=p*9.;float s=h1(floor(q)),d=length(fract(q)-.5-(vec2(h1(floor(q)+3.),h1(floor(q)+7.))-.5)*.6);c+=wg*(step(.9,s)*exp(-d*d*240.)*(.3+.3*sin(T*2.+s*90.))*c3+fbm(p*.8+T*.02)*fbm(p*1.5-T*.015)*mix(c1,c2,v.y)*.22*(.5+bass));}
 o=vec4(c,1.);}`);

/* ---- the tunnel: a real 3D cave, folded into a pattern, flown through at the speed of the music ---- */
const TUN = prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D ear;uniform float T,go,bass,mid,kick,ring,sym,amt;uniform vec2 asp;uniform vec3 c1,c2,c3,bg;uniform vec4 e1,e2;
vec2 pth(float z){return vec2(sin(z*.21)*.55+sin(z*.083)*.5,cos(z*.17)*.5);}
float G;float mp(vec3 p){vec2 q=p.xy-pth(p.z);float a=p.z*(.10+.18*(e1.x-.5)),s=sin(a),c=cos(a);q=mat2(c,-s,s,c)*q;float r=length(q)+1e-5,se=6.28318/sym,an=atan(q.y,q.x+1e-9);an=abs(mod(an,se)-se*.5);q=vec2(cos(an),sin(an))*r;vec3 k=vec3(q,p.z*.8)*(2.3+2.2*e1.y);G=dot(sin(k),cos(k.yzx));float w=G*(.30+.16*bass);w+=.06*dot(sin(k*3.1),cos(k.zxy*2.7));return (1.12-r+w)*.5;}
void main(){vec2 p=(v*2.-1.)*asp;vec3 ro=vec3(pth(go),go),tg=vec3(pth(go+1.6),go+1.6),f=normalize(tg-ro),s=normalize(cross(vec3(sin(T*.13)*.4,1.,0.),f)),u=cross(f,s),rd=normalize(p.x*s+p.y*u+(1.15-.25*kick)*f);float t=.05,d=0.;vec3 gl=vec3(0.);
 for(int i=0;i<46;i++){vec3 q=ro+rd*t;d=mp(q);float b=exp(-pow(abs(fract((q.z-go)*.12-ring)-.5)*9.,2.));gl+=mix(c1,c3,.5+.5*sin(q.z*.7))*(.0035+.03*b*kick+.006*b)/(.02+d*d*6.);if(d<.004||t>15.)break;t+=max(d,.012);}
 vec3 c=gl*.16;if(t<15.){vec3 q=ro+rd*t;float e=.01,g0=G,m=mp(q);vec3 n=normalize(vec3(mp(q+vec3(e,0,0))-m,mp(q+vec3(0,e,0))-m,mp(q+vec3(0,0,e))-m));vec3 l=normalize(ro+f*2.5-q);float df=max(dot(n,l),0.),sp=pow(max(dot(reflect(rd,n),l),0.),22.),fr=pow(1.-max(dot(n,-rd),0.),3.);float cr=.5+.5*sin(g0*9.+q.z*2.);vec3 al=mix(mix(c1,c2,.5+.5*sin(q.z*.8+g0*1.8)),c3,smoothstep(.2,1.1,g0));al*=al*1.5;float hd=max(dot(n,-rd),0.)*.27+.32*pow(max(dot(n,normalize(ro+f*.9+u*.4-q)),0.),2.);c+=(al*(df*df*.9+hd+.03)*(.35+.65*cr)*(.45+1.5*textureLod(ear,vec2(clamp(atan(abs(q.x-pth(q.z).x),-(q.y-pth(q.z).y))/3.14159,.02,.98),.25),0.).r)+sp*.5*mix(al,vec3(1.),.5)+c2*fr*.35)*exp(-t*.2);}
 o=vec4(mix(c,bg*1.5,smoothstep(5.,15.,t)*.6)*amt,1.);}`);

/* ---- memory: the last picture, pushed along by this song's equations and by the liquid. this is how the old Winamp visualizers worked ---- */
const MEM = prog(FULL, NOISE + `in vec2 v;out vec4 o;uniform sampler2D prev,now,vel,fl;uniform vec4 e1,e2;uniform float zoom,T,dt,kick,bass,mid,seed,melt,real,decay,cut,clear_,eqA,flA,snap,drift,mosh,sharp,dimmer;uniform vec2 px,asp;
void main(){vec2 c=(v-.5)*asp;float r=length(c)+1e-4,k60=dt*60.;
 float zm=1.-(.011*(e1.x-.25)+.012*(e1.y-.4)*sin(r*(5.+9.*e1.z)-T*.7)+.018*kick)*k60*eqA-zoom*(.016+.022*bass+.030*kick)*k60,an=(.011*(e1.w-.5)+.014*(e2.x-.5)*sin(r*(4.+8.*e2.y)+T*.5)+.006*mid*(e2.z-.5)+.055*snap)*k60*eqA;
 vec2 w=mat2(cos(an),-sin(an),sin(an),cos(an))*c*zm+vec2(sin(c.y*(6.+10.*e2.z)+T*.8),cos(c.x*(6.+10.*e2.w)-T*.7))*.0011*(1.+2.*mid)*k60*eqA;
 vec2 ld=texture(fl,v).xy*dt/(2.*asp);vec2 b0=.5+w/asp-ld*flA+vec2(sin(v.y*9.+T*.7)*.0016,-.0014-.002*bass)*k60*drift;
 vec3 a=texture(prev,b0).rgb;if(drift>.02)a=mix(a,(texture(prev,b0+vec2(px.x*2.,0.)).rgb+texture(prev,b0-vec2(px.x*2.,0.)).rgb)*.5,.4*drift);
 if(sharp>.01){vec3 m=(texture(prev,b0+vec2(px.x*1.5,0.)).rgb+texture(prev,b0-vec2(px.x*1.5,0.)).rgb+texture(prev,b0+vec2(0.,px.y*1.5)).rgb+texture(prev,b0-vec2(0.,px.y*1.5)).rgb)*.25;a=max(a+(a-m)*sharp,0.);}
 a*=pow(decay,k60);
 if(mosh>.01||melt>.01){vec2 g=vec2(20.,20.*px.x/px.y),b=floor(v*g);vec4 q=texture(vel,(b+.5)/g);vec2 mo=q.xy/max(q.w,.35);float k=h1(b+floor(seed)*7.1),kb=h1(b*1.7+floor(seed)*3.3);vec2 jit=(vec2(k,kb)-.5)*.045*kick*step(.45,h1(floor(b/3.)+floor(seed)));
  vec3 a3=texture(prev,v-mo*1.15*real-jit-ld*1.5-vec2(.0009,-.0013)*(kb-.35)*(1.+mid*3.)*k60).rgb*pow(mix(.994,.72,step(.972,h1(b+floor(T*9.)))),k60);float ga=dot(a3,vec3(.3,.59,.11));a3=max(mix(vec3(ga),a3,1.+.006*k60)-.0026*k60,0.);a=mix(a,a3,mosh);
  vec4 qs=texture(vel,v);a=mix(a,texture(prev,v-qs.xy/max(qs.w,.35)*1.3*real-ld*1.5-vec2(sin(v.y*14.+T),.9)*.0012*k60).rgb*pow(.99,k60)-.0012*k60,melt);a=max(a,0.);}
 vec4 nn=texture(now,v);vec3 n=nn.rgb*(1.-.45*melt)*dimmer;float hi=max(max(n.r,n.g),max(n.b,1e-4));n=mix(1.-exp(-n),n/hi*(1.-exp(-hi)),.85);
 a*=1.-nn.a*.6;a*=(1.-cut)*(1.-clear_*smoothstep(.05,.9,texture(vel,v).w));o=vec4(min(max(a,n),vec3(1.)),nn.a);}`);
const BLUR = prog(FULL, `in vec2 v;out vec4 o;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture(t,v).rgb*.227;c+=(texture(t,v+d*1.38).rgb+texture(t,v-d*1.38).rgb)*.316;c+=(texture(t,v+d*3.23).rgb+texture(t,v-d*3.23).rgb)*.0703;o=vec4(c,1);}`);

/* ---- the last pass: glow, tape, lens, liquid shine, grain ---- */
const OUT = prog(FULL, NOISE + `in vec2 v;out vec4 o;uniform sampler2D t,g,g2,wd,ry;uniform float ray,shore;uniform vec3 bg,c2;uniform float T,kick,bass,vhs,mosh,chr,blm,sat,fold,liq,wor,duck,sym,flash;uniform vec2 px,asp;
vec3 S(vec2 u,float s){return vec3(texture(t,u+vec2(s,0)).r,texture(t,u).g,texture(t,u-vec2(s,0)).b);}
float L(vec2 u){return dot(texture(t,u).rgb*.35+texture(g,u).rgb*.65,vec3(.3,.5,.2));}
void main(){vec2 u=v;
 if(fold>.5){vec2 c=(v-.5)*asp;float r=length(c)+1e-5,a=atan(c.y,c.x+1e-9)+T*.06,se=6.28318/sym;a=abs(mod(a,se)-se*.5);u=.5+vec2(cos(a),sin(a))*r/asp;u=1.-abs(1.-mod(abs(u),2.));}
 u=.5+(u-.5)*(1.-.032*kick);float line=floor(v.y/px.y/2.);u.x+=vhs*(sin(v.y*40.+T*2.)*.0008+(h1(vec2(line,floor(T*24.)))-.5)*.0028);float tb=fract(v.y+T*.06);u.x+=vhs*smoothstep(.06,0.,abs(tb-.5))*.02*sin(v.y*300.+T*20.);
 float s=chr+vhs*.0055+mosh*(.002+.014*kick);vec3 c=S(u,s),b=texture(g,u).rgb,b2=texture(g2,u).rgb;float cov=texture(t,u).a;
 if(liq>.01){vec2 e=px*2.6;float h=L(u),hx=L(u+vec2(e.x,0.))-L(u-vec2(e.x,0.)),hy=L(u+vec2(0.,e.y))-L(u-vec2(0.,e.y));vec3 n=normalize(vec3(-hx,-hy,.10)),l=normalize(vec3(.5*sin(T*.3),.75,.65));float df=max(dot(n,l),0.),sp=pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),60.)*smoothstep(.03,.2,h);vec3 q=c*(.30+1.05*df)+sp*(.28+.7*c)+c2*pow(1.-n.z,1.5)*.28*smoothstep(.02,.2,h);c=mix(c,q,liq);}
 if(vhs>.01){vec3 bl=(texture(t,u+vec2(.012,0)).rgb+texture(t,u-vec2(.012,0)).rgb)*.5;float y=dot(c,vec3(.3,.59,.11));c=mix(c,y+(bl-dot(bl,vec3(.3,.59,.11)))*1.3,vhs*.5);}
 vec3 wo=texture(wd,u).rgb;c=c*(1.-.2*duck)+wo*wor*(1.-.7*duck*step(wor,1.01))*(1.-cov)*(1.-.7*clamp(dot(c,vec3(.4)),0.,1.));
 c+=(b*blm+b2*blm*.55)*(1.+kick*.15+flash)+texture(ry,u).rgb*ray;float r=length((v-.5)*vec2(1.,.8));c+=bg*(1.15-r)*(.5+bass*.55)*(1.-cov)*(1.-shore);
 float gy=dot(c,vec3(.3,.59,.11));c=max(vec3(0.),mix(vec3(gy),c,sat));c=mix(c,c*vec3(1.1,.99,.84)+vec3(.05,.03,.035),vhs);c*=1.-vhs*.12*step(.5,fract(gl_FragCoord.y/3.));
 c+=(h1(gl_FragCoord.xy+fract(T)*91.)-.5)*(.022+vhs*.085+mosh*.03);c*=1.-r*r*.85;float hi=max(c.r,max(c.g,c.b))+1e-4,to=hi<.55?hi:.55+.45*(1.-exp(-(hi-.55)*1.15));c*=to/hi;c=mix(c,vec3(to),smoothstep(1.1,4.5,hi)*.55);o=vec4(c,1);}`);
