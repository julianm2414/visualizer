import numpy as np, librosa, soundfile as sf, json
SR=44100; rng=np.random.default_rng(3); out={}
def env(n,d): return np.exp(-np.arange(n)/SR/d)
def kick(): n=int(.35*SR); t=np.arange(n)/SR; f=45+110*np.exp(-t/.03); return np.sin(2*np.pi*np.cumsum(f)/SR)*env(n,.11)+.25*rng.standard_normal(n)*env(n,.003)
def snare(): n=int(.25*SR); t=np.arange(n)/SR; return .55*rng.standard_normal(n)*env(n,.06)+.5*np.sin(2*np.pi*190*t)*env(n,.05)
def hat(o=False): n=int((.2 if o else .06)*SR); x=np.diff(rng.standard_normal(n+2),2); return .22*x*env(n,.07 if o else .016)
def saw(f,n): t=np.arange(n)/SR; return 2*((t*f)%1)-1
def lp(x,a): 
    from scipy.signal import lfilter; return lfilter([a],[1,a-1],lfilter([a],[1,a-1],x))
v,_=librosa.load('/home/claude/librosa/data/audio/5703-47212-0000.ogg',sr=SR); v=v/np.abs(v).max()
def song(name,bpm,K,S,H,bars,swing=0,voc=.0,dist=1,chord=.08,bassv=.3):
    st=60/bpm/4; L=int((bars*16*st+1)*SR); x=np.zeros(L); T={'kick':[],'snare':[],'hat':[],'beat':[]}
    def put(s,t,g): i=int(t*SR); e=min(L,i+len(s)); x[i:e]+=s[:e-i]*g
    bass=np.zeros(L)
    for b in range(bars):
        for s in range(16):
            t=(b*16+s)*st+(swing*st if s%2 else 0)+.1
            if s%4==0: T['beat'].append(t)
            if s in K[b%len(K)]: put(kick(),t,.9); T['kick'].append(t)
            if s in S: put(snare(),t,.7); T['snare'].append(t)
            if s in H: put(hat(s%8==6),t,.8); T['hat'].append(t)
        f=[55,55,65.4,49][b%4]; i=int((b*16*st+.1)*SR); n=int(16*st*SR); bass[i:i+n]+=saw(f,n)[:len(bass[i:i+n])]
        for m in (4,4.76,5.99,7.13): x[i:i+n]+=chord*.3*lp(saw(f*m,n),.25)[:len(x[i:i+n])]
    x+=bassv*lp(bass,.08)
    if voc: r=np.tile(v,int(np.ceil(L/len(v))))[:L]; x+=voc*r
    x=np.tanh(x*dist); x/=np.abs(x).max(); sf.write(f'{name}.wav',x,SR); out[name]=T
song('hiphop92',92,[[0,6,10],[0,7,10,13]],[4,12],range(0,16,2),14,.18,.25)
song('house126',126,[[0,4,8,12]],[4,12],[2,6,10,14],18)
song('trap140',140,[[0,7,10],[0,3,11]],[8],[0,2,4,6,8,9,10,11,12,14],20,0,.2,1.5)
song('dnb174',174,[[0,10],[0,10]],[4,12],range(0,16,2),24)
song('noise108',108,[[0,3,8,11],[0,6,8]],[4,12,14],range(0,16,1),16,0,.5,5,.3,.6)
json.dump(out,open('truth.json','w'))
A='/home/claude/librosa/data/audio/'
for n,f in dict(vibe='Kevin_MacLeod_-_Vibe_Ace.hq.ogg',choice='admiralbob77_-_Choice_-_Drum-bass.hq.ogg',fishin='Karissa_Hobbs_-_Lets_Go_Fishin.hq.ogg',ragtime='442789__lena-orsa__happy-music-pistachio-ice-cream-ragtime.hq.ogg').items():
    y,_=librosa.load(A+f,sr=SR,duration=45); y/=np.abs(y).max(); sf.write(n+'.wav',y,SR)
    tp,b=librosa.beat.beat_track(y=y,sr=SR,hop_length=256); on=librosa.onset.onset_detect(y=y,sr=SR,hop_length=256,units='time'); out[n]={'beat':librosa.frames_to_time(b,sr=SR,hop_length=256).tolist(),'onset':on.tolist(),'lib_bpm':float(np.atleast_1d(tp)[0])}; print(n,out[n]['lib_bpm'],len(y)/SR)
json.dump(out,open('truth.json','w'))
# the same songs out of a phone speaker, across a room, into a phone mic
from scipy.signal import butter,sosfilt,fftconvolve
hp=butter(4,260,'high',fs=SR,output='sos'); lpf=butter(2,11000,'low',fs=SR,output='sos'); n=int(.25*SR); ir=rng.standard_normal(n)*np.exp(-np.arange(n)/SR/.07)*.06; ir[0]=1
for k in out:
    y,_=sf.read(k+'.wav'); z=fftconvolve(sosfilt(lpf,sosfilt(hp,y)),ir)[:len(y)]; z=np.tanh(z*2); z*=.02/np.sqrt((z**2).mean()); z+=rng.standard_normal(len(z))*.0009+np.sin(np.arange(len(z))*2*np.pi*60/SR)*.0008; sf.write(k+'_room.wav',z,SR)
