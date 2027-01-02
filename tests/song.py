# a whole song with parts that come back: intro, verse, chorus, verse, chorus, bridge, chorus. then out of a tv, in a room
exec(open('make.py').read().split("song('hiphop92'")[0])
from scipy.signal import butter,sosfilt,fftconvolve
def sect(bpm,bars,K,S,H,bassn,lead,gain,chord,vox=0,seed=0):
    st=60/bpm/4; L=int(bars*16*st*SR); x=np.zeros(L); ev={'kick':[],'snare':[],'hat':[]}
    def put(s,t,g): i=int(t*SR); e=min(L,i+len(s)); x[i:e]+=s[:e-i]*g
    for b in range(bars):
        for s in range(16):
            t=(b*16+s)*st
            if s in K[b%len(K)]: put(kick(),t,.9); ev['kick'].append(t)
            if s in S: put(snare(),t,.7); ev['snare'].append(t)
            if s in H: put(hat(s%8==6),t,.8); ev['hat'].append(t)
            if lead and lead[(b*16+s)%len(lead)]:
                f=lead[(b*16+s)%len(lead)]; n=int(st*1.8*SR); q=np.arange(n)/SR; put(np.sin(2*np.pi*f*q+1.5*np.sin(2*np.pi*f*2*q)*np.exp(-q*6))*np.exp(-q*5),t,.35)
        f=bassn[b%len(bassn)]; i=int(b*16*st*SR); n=min(L-i,int(16*st*SR)); x[i:i+n]+=.3*lp(saw(f,n),.1)
        for m in (4,4.76,5.99): x[i:i+n]+=chord*lp(saw(f*m,n),.25)
    return x*gain,ev
A4=440; verseL=[220,0,0,262,0,0,330,0,0,0,294,0,0,262,0,0]; chorL=[440,0,523,0,659,0,523,0,587,0,0,494,0,440,0,392,523,0,0,659,0,784,0,0,659,0,587,0,523,0,494,0]
V=dict(bpm=104,bars=8,K=[[0,10],[0,7,10]],S=[4,12],H=range(0,16,4),bassn=[55,55,49,49],lead=verseL,gain=.6,chord=.02); Ch=dict(bpm=104,bars=8,K=[[0,4,8,12]],S=[4,12],H=range(0,16,2),bassn=[65.4,49,55,43.6],lead=chorL,gain=1,chord=.08)
I=dict(bpm=104,bars=4,K=[[0]],S=[],H=[],bassn=[55],lead=verseL,gain=.35,chord=.03); Br=dict(bpm=104,bars=6,K=[[]],S=[],H=[0,8],bassn=[41.2,46.2],lead=[330,0,0,0,0,0,392,0],gain=.4,chord=.06)
order=[('intro',I),('verse',V),('chorus',Ch),('verse',V),('chorus',Ch),('bridge',Br),('chorus',Ch)]; xs=[];t=0;T={'kick':[],'snare':[],'hat':[],'beat':[],'parts':[]}
for n,d in order:
    x,e=sect(**d); T['parts'].append([n,t]); [T[k].extend([t+q for q in e[k]]) for k in e]; xs.append(x); t+=len(x)/SR
x=np.concatenate(xs); T['beat']=list(np.arange(0,t,60/104)); x=np.tanh(x*1.2); x/=abs(x).max(); hp=butter(4,120,'high',fs=SR,output='sos'); n=int(.3*SR); ir=rng.standard_normal(n)*np.exp(-np.arange(n)/SR/.08)*.05; ir[0]=1; z=fftconvolve(sosfilt(hp,x),ir)[:len(x)]; z*=.02/np.sqrt((z**2).mean()); z+=rng.standard_normal(len(z))*.0008
z.astype('float32').tofile('whole_room.f32'); (np.clip(z,-1,1)*32767).astype('int16').tofile('whole_room.s16'); json.dump(T,open('whole.json','w')); print(t,T['parts'])
