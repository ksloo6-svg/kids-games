"""효과음과 배경 음악을 처음부터 만든다 (외부 소리 없음, numpy·scipy·ffmpeg).
   python tools/sounds.py [이름...]  →  snd/*.mp3
   음악은 끝과 처음이 이어지게 둥글게(원형으로) 섞고, 앞뒤로 .1초씩 겹쳐 담는다. 되풀이 구간은 js/sound.js의 LOOP에 적는다."""
import os,subprocess,sys
import numpy as np
from scipy.signal import butter,sosfilt
from scipy.fft import rfft,irfft
SR=44100; OUT=os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),'snd'); rng=np.random.default_rng(5)
hz=lambda n:440*2**((n-69)/12)
NOTE={k:i for i,k in enumerate(['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'])}
def nn(s): return NOTE[s[:-1]]+12*(int(s[-1])+1)
def T(d): return np.arange(int(d*SR))/SR
def lp(x,f,o=2): return sosfilt(butter(o,min(f,SR*.45),'low',fs=SR,output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x)
def bp(x,a,b,o=2): return sosfilt(butter(o,[a,b],'band',fs=SR,output='sos'),x)
def noise(n): return rng.standard_normal(n)
def env(n,a=.004,r=.02): # 앞뒤를 부드럽게
    e=np.ones(n); i=max(1,min(n,int(a*SR))); j=max(1,min(n,int(r*SR))); e[:i]*=np.linspace(0,1,i); e[-j:]*=np.linspace(1,0,j)**1.5; return e

# ---------- 악기 ----------
def saw(f,n,ph=0.):
    d=f/SR if np.isscalar(f) else f/SR; p=(ph+np.arange(n)*d)%1 if np.isscalar(d) else (ph+np.cumsum(d))%1; d=np.broadcast_to(d,(n,)); y=2*p-1
    a=p<d; x=p[a]/d[a]; y[a]-=x+x-x*x-1; b=p>1-d; x=(p[b]-1)/d[b]; y[b]-=x*x+x+x+1; return y
def square(f,n,w=.5): return (saw(f,n)-saw(f,n,w))*.5
cache={}
def memo(fn):
    def g(*a,**k):
        key=(fn.__name__,a,tuple(sorted(k.items())))
        if key not in cache: cache[key]=fn(*a,**k)
        return cache[key]
    return g
def harm(f,d,amp,dec,K=36): # 배음마다 따로 사라지는 소리 (튕기는 소리에 알맞다)
    t=T(d); k=np.arange(1,max(2,min(K,int(14000/f)))+1)[:,None]; return (amp(k)*np.exp(-dec(k)*t)*np.sin(2*np.pi*f*k*t)).sum(0)
@memo
def pluck(n,d,b=1.): f=hz(n); return harm(f,d,lambda k:1/k**1.1,lambda k:3.2+k*1.9/b)*env(int(d*SR),.002,.03)
@memo
def bass(n,d): f=hz(n); y=harm(f,d,lambda k:1/k,lambda k:1.5+k*.85,26); return np.tanh((y+.5*np.sin(2*np.pi*f*T(d)))*1.3)*env(int(d*SR),.003,.02)
@memo
def lead(n,d,vib=1.):
    f=hz(n); N=int(d*SR); t=T(d); v=1+.0045*vib*np.sin(2*np.pi*5.6*t)*np.clip((t-.14)/.15,0,1); y=sum(saw(f*v*c,N,p)*g for c,p,g in((1,0,.5),(1.006,.3,.4),(.994,.7,.4)))+.45*square(f*v*.5,N,.42)
    return lp(y,min(9000,f*7),2)*env(N,.006,.05)*(.72+.28*np.exp(-t*6))
@memo
def chip(n,d): f=hz(n); N=int(d*SR); t=T(d); return lp(square(f*(1+.004*np.sin(2*np.pi*6*t)*np.clip((t-.1)/.1,0,1)),N,.28),7500)*env(N,.003,.03)*(.45+.55*np.exp(-t*7))
@memo
def ssaw(n,d,side): # 여러 겹 톱니파 (좌우가 조금 다름)
    N=int(d*SR); r=np.random.default_rng(int(n)*7+side); return lp(sum(saw(hz(n)*(1+c*.0095+side*.0007),N,r.random()) for c in(-1,-.62,-.25,0,.28,.6,1))/3.2,5200)
@memo
def epiano(n,d): f=hz(n); t=T(d); return (np.sin(2*np.pi*f*t+1.5*np.exp(-t*5)*np.sin(2*np.pi*f*t))+.22*np.exp(-t*9)*np.sin(2*np.pi*f*4*t)+.35*np.sin(2*np.pi*f*2*t)*np.exp(-t*3))*np.exp(-t*1.3)*env(int(d*SR),.004,.08)
@memo
def bell(n,d): f=hz(n); t=T(d); return (np.sin(2*np.pi*f*t)*np.exp(-t*3.5)+.5*np.sin(2*np.pi*f*2.0*t)*np.exp(-t*5)+.33*np.sin(2*np.pi*f*3.01*t)*np.exp(-t*8)+.16*np.sin(2*np.pi*f*5.43*t)*np.exp(-t*14))*env(int(d*SR),.0015,.04)
@memo
def marimba(n,d): f=hz(n); t=T(d); return (np.sin(2*np.pi*f*t)*np.exp(-t*7)+.35*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*22)+.12*np.sin(2*np.pi*f*9.2*t)*np.exp(-t*50))*env(int(d*SR),.0015,.04)
@memo
def chug(n,d,mute=1): # 기타처럼 거친 5도 화음
    N=int(d*SR); t=T(d); y=saw(hz(n),N)+saw(hz(n+7)*1.002,N,.3)+.8*saw(hz(n+12)*.998,N,.6); y=np.tanh(y*2.2); y=lp(hp(y,110),2600 if mute else 4200,3); return y*(np.exp(-t*(13 if mute else 2.2)))*env(N,.003,.03)
# 북
def kick(p=1.): t=T(.34); return np.sin(2*np.pi*(46*t+ (150*p)*(1-np.exp(-t*34))/34))*np.exp(-t*8.5)*1.05+hp(noise(len(t)),2500)*np.exp(-t*260)*.18
def clap(): t=T(.26); n=bp(noise(len(t)),900,5200); e=sum(np.where(t>=s,np.exp(-(t-s)*(210 if s<.03 else 21)),0) for s in(0,.011,.022,.031)); return n*e*.62
def snare(): t=T(.24); return (hp(noise(len(t)),1500)*np.exp(-t*20)*.42+np.sin(2*np.pi*(188*t+30*(1-np.exp(-t*40))/40))*np.exp(-t*24)*.75)
def hat(d=.045): t=T(d*3+.02); return hp(noise(len(t)),7600,4)*np.exp(-t/d)*.33
def shaker(): t=T(.11); return bp(noise(len(t)),5200,12000)*np.minimum(1,t/.025)*np.exp(-t*34)*.4
def crash(d=1.9): t=T(d); x=hp(noise(len(t)),4200,2)*np.exp(-t*2.6); m=sum(np.sin(2*np.pi*f*t+f) for f in(3170,4130,5230,6470,7910))*.05*np.exp(-t*4); return (x*.32+m*.6)*env(len(t),.001,.3)
def tom(f): t=T(.3); return np.sin(2*np.pi*(f*t+f*.9*(1-np.exp(-t*26))/26))*np.exp(-t*9)
def riser(d): t=T(d); n=noise(len(t)); k=t/d; return (bp(n,700,2600)*(1-k)+hp(n,3600)*k)*k**2*.35

# ---------- 악보 ----------
class Song:
    def __init__(s,spb,bars): s.b=spb; s.q=spb//4; s.N=spb*4*bars; s.bars=bars; s.bus={}
    def track(s,k): return s.bus.setdefault(k,np.zeros((2,s.N)))
    def put(s,k,x,at,g=1.,pan=0.): # 끝을 넘으면 처음으로 이어 넣는다
        B=s.track(k); at=int(at)%s.N; x=x if x.ndim==2 else np.stack([x*min(1,1-pan),x*min(1,1+pan)]); x=x*g; i=0; L=x.shape[1]
        while i<L: m=min(L-i,s.N-at); B[:,at:at+m]+=x[:,i:i+m]; i+=m; at=0
    def at(s,bar,step=0): return (bar*16+step)*s.q
    def d(s,steps): return steps*s.q/SR
    def melody(s,k,ins,bar,M,g=1.,tr=0,pan=0.,gate=.94):
        for i,row in enumerate(M):
            for st,ln,no in row: s.put(k,ins(nn(no)+tr,round(s.d(ln)*gate,4)),s.at(bar+i,st),g,pan)
    def duck(s,k,deep=.55,rel=.16,beats=(0,1,2,3)): # 북이 칠 때 살짝 비켜 준다
        g=np.ones(s.N); t=np.arange(s.b*4); e=np.ones(s.b*4)
        for b in beats: x=np.maximum(0,t-b*s.b)/SR; e=np.where(t>=b*s.b,1-deep*np.exp(-(x/rel)**1.5*1.2),e)
        s.track(k)[:]*=np.tile(e,s.bars)
    def fx(s,k,fn): s.bus[k]=fn(s.track(k))
    def reverb(s,k,sec,mix,lo=300,hi=6500,pre=.012): # 원형 울림
        n=int(sec*SR); t=np.arange(n)/SR; B=s.track(k); X=rfft(B,axis=1); r=np.random.default_rng(3)
        ir=np.stack([lp(hp(r.standard_normal(n),lo),hi)*np.exp(-t*6.2/sec) for _ in(0,1)]); ir/=np.sqrt((ir**2).sum(1,keepdims=True)); h=np.zeros((2,s.N)); p=int(pre*SR); h[:,p:p+n]=ir; s.bus[k]=B+mix*irfft(X*rfft(h,axis=1),s.N,axis=1)
    def delay(s,k,steps,fb,mix):
        B=s.track(k); o=B.copy()
        for i in range(1,5): w=np.roll(B,i*steps*s.q,axis=1); o+=mix*fb**(i-1)*(w if i%2 else w[::-1])
        s.bus[k]=o
    def eq(s,X,pts): # [(Hz, dB)...]
        f=np.fft.rfftfreq(s.N,1/SR); g=10**(np.interp(np.log10(f+1),[np.log10(a) for a,_ in pts],[b for _,b in pts])/20); return irfft(rfft(X,axis=1)*g,s.N,axis=1)
    def mix(s,G,drive=1.25,rms=-16.5):
        X=sum(s.bus[k]*g for k,g in G.items()); X=s.eq(X,[(1,-40),(28,-18),(45,0),(180,0),(320,-1.5),(900,.5),(2500,2.5),(4200,2.),(9000,2.),(16000,-3)]); X/=np.sqrt((X**2).mean()); X=np.tanh(X*.30*drive)/drive
        X*=10**(rms/20)/np.sqrt((X**2).mean()); return X*min(1,.93/np.abs(X).max())
CH={'C':(0,4,7),'Dm':(2,5,9),'Em':(4,7,11),'F':(5,9,12),'G':(7,11,14),'Am':(9,12,16),'D':(2,6,9),'A':(9,13,16),'Bm':(11,14,18),'F#m':(6,9,13),'Cb':(0,4,7)}
def chord(c,lo): # lo 위로 가까운 자리로 뒤집은 화음
    R=[]
    for x in CH[c]:
        n=x%12+12*(lo//12); R.append(n if n>=lo else n+12)
    return sorted(R)
def fill(s,k,bar,snr,start=8,g=.5):
    for i in range(start,16): s.put(k,snr,s.at(bar,i),g*(.35+.65*(i-start)/(16-start)))

def race1():
    """달려라 하늘 길: 140bpm, 밝은 유로비트"""
    s=Song(18900,32); V=['Am','F','C','G']*2; H=['F','G','Em','Am','F','G','C','C']; prog=V+H+V+H
    K,C,S,HC,HO,CR=kick(),clap(),snare(),hat(.028),hat(.11),crash()
    for b in range(32):
        cho=b//8%2; c=prog[b]; root=CH[c][0]%12+36; root=root if root>=40 else root+12
        for q in range(4):
            s.put('dr',K,s.at(b,q*4),.95)
            if q%2: s.put('dr',C,s.at(b,q*4),.62 if cho else .5)
            s.put('dr',HO,s.at(b,q*4+2),.62 if cho else .42,.12)
        for i in range(16):
            if i%4!=2: s.put('dr',HC,s.at(b,i),(.34,.16,0,.22)[i%4]*(1.1 if cho else .9),-.15 if i%2 else .1)
        for q in range(4): # 굴러가는 베이스
            for i,o,g in((1,0,.62),(2,0,.95),(3,12 if cho or q==3 else 0,.70)): s.put('ba',bass(root+o,round(s.d(1)*.92,4)),s.at(b,q*4+i),g)
            s.put('ba',bass(root,round(s.d(1)*.8,4)),s.at(b,q*4),.45)
        R=chord(c,60)
        if cho:
            for n in R+[R[0]+12]: s.put('pad',np.stack([ssaw(n,round(s.d(16)*.985,4),e)*env(int(round(s.d(16)*.985,4)*SR),.01,.05) for e in(0,1)]),s.at(b),.17)
        else:
            for st in(2,6,10,13): # 엇박 화음
                for n in R: s.put('pad',np.stack([ssaw(n,round(s.d(2)*.7,4),e)*env(int(round(s.d(2)*.7,4)*SR),.004,.05) for e in(0,1)]),s.at(b,st),.15)
        A=chord(c,69); A=A+[A[0]+12]; pat=[0,1,2,3,2,1,2,3,0,1,2,3,2,3,1,2]
        for i in range(16): s.put('arp',pluck(A[pat[i]],round(s.d(2.5),4),1.5),s.at(b,i),(.30 if i%4==0 else .2)*(.75 if cho else 1.1),.45*np.sin(i*1.9+b))
    HM=[[(0,3,'A5'),(3,3,'G5'),(6,2,'F5'),(8,4,'E5'),(12,4,'C5')],[(0,3,'D5'),(3,3,'E5'),(6,2,'F5'),(8,6,'G5'),(14,2,'D5')],[(0,3,'G5'),(3,3,'E5'),(6,2,'D5'),(8,4,'B4'),(12,4,'D5')],[(0,3,'C5'),(3,3,'D5'),(6,2,'E5'),(8,6,'E5'),(14,2,'G5')],
        [(0,3,'A5'),(3,3,'G5'),(6,2,'A5'),(8,4,'C6'),(12,4,'A5')],[(0,3,'B5'),(3,3,'A5'),(6,2,'G5'),(8,4,'D5'),(12,4,'G5')],[(0,3,'G5'),(3,3,'E5'),(6,2,'G5'),(8,8,'C6')],[(4,2,'E5'),(6,2,'G5'),(8,2,'C6'),(10,2,'G5'),(12,2,'E5'),(14,2,'D5')]]
    # 두 번째 후렴에 얹는 아래 화음
    HL=[[(0,3,'F5'),(3,3,'E5'),(6,2,'C5'),(8,4,'C5'),(12,4,'A4')],[(0,3,'B4'),(3,3,'B4'),(6,2,'D5'),(8,6,'D5'),(14,2,'B4')],[(0,3,'E5'),(3,3,'B4'),(6,2,'B4'),(8,4,'G4'),(12,4,'B4')],[(0,3,'A4'),(3,3,'A4'),(6,2,'C5'),(8,6,'C5'),(14,2,'E5')],
        [(0,3,'F5'),(3,3,'E5'),(6,2,'F5'),(8,4,'A5'),(12,4,'F5')],[(0,3,'G5'),(3,3,'F5'),(6,2,'D5'),(8,4,'B4'),(12,4,'D5')],[(0,3,'E5'),(3,3,'C5'),(6,2,'E5'),(8,8,'G5')],[]]
    VM=[[(0,2,'E5'),(2,2,'E5'),(4,2,'D5'),(6,4,'E5'),(12,2,'C5'),(14,2,'D5')],[(0,6,'C5'),(6,2,'A4'),(8,4,'C5'),(12,4,'D5')],[(0,2,'E5'),(2,2,'E5'),(4,2,'D5'),(6,4,'E5'),(12,4,'G5')],[(0,8,'D5'),(12,2,'B4'),(14,2,'D5')],
        [(0,2,'E5'),(2,2,'E5'),(4,2,'D5'),(6,4,'E5'),(12,2,'G5'),(14,2,'A5')],[(0,6,'A5'),(6,2,'G5'),(8,4,'F5'),(12,4,'C5')],[(0,2,'E5'),(2,2,'G5'),(4,2,'E5'),(6,4,'C5'),(12,4,'E5')],[(0,4,'D5'),(4,4,'G5'),(8,4,'B5'),(12,4,'D6')]]
    s.melody('ld',lead,8,HM,.34); s.melody('ld',lead,24,HM,.34); s.melody('ld',lead,24,HL,.19,0,.25); s.melody('ld2',chip,24,HM,.11,12,-.2)
    s.melody('ld2',chip,0,[VM[0],[],VM[2],[],VM[4],[],VM[6],[]],.24); s.melody('ld2',chip,16,VM,.30)
    for b in(0,8,16,24): s.put('dr',CR,s.at(b),.55,.1)
    for b in(7,15,23,31): fill(s,'dr',b,S,8 if b%16==7 else 12,.62); s.put('dr',riser(s.d(16)),s.at(b),.55)
    s.duck('ba',.45,.10); s.duck('pad',.72,.17); s.duck('arp',.35,.12); s.duck('ld',.18,.1)
    s.delay('arp',3,.45,.32); s.delay('ld',6,.4,.22); s.delay('ld2',3,.45,.30); s.reverb('ld',1.5,.24); s.reverb('ld2',1.4,.2); s.reverb('arp',1.6,.3); s.reverb('pad',1.8,.25); s.reverb('dr',.5,.09,500)
    return s,s.mix(dict(dr=.80,ba=.44,pad=1.2,arp=.85,ld=1.35,ld2=1.35),1.35,-15.5)

def race2():
    """붕붕 협곡 길: 135bpm, 신나는 록"""
    s=Song(19600,32); V=['D','D','C','G','D','D','C','A']; H=['Bm','G','D','A','Bm','G','D','A']; prog=V+H+V+H
    K,S,C,HC,HO,CR=kick(.9),snare(),clap(),hat(.03),hat(.13),crash(); toms=[tom(f) for f in(210,165,125)]
    for b in range(32):
        cho=b//8%2; c=prog[b]; r0=CH[c][0]%12+36; r0=r0 if r0>=38 else r0+12
        for st,g in((0,1),(6,.8),(8,.95),(14,.55)) if not cho else((0,1),(3,.6),(6,.8),(8,.95),(10,.7),(14,.6)): s.put('dr',K,s.at(b,st),g*.95)
        for st in(4,12): s.put('dr',S,s.at(b,st),.95); s.put('dr',C,s.at(b,st),.34)
        for i in range(0,16,2): s.put('dr',HO if cho and i%4==0 else HC,s.at(b,i),(.62 if i%4==0 else .42),.15)
        for i in range(1,16,2): s.put('dr',shaker(),s.at(b,i),.5,-.25)
        for i in range(8): # 기타: 8분음표로 달린다
            mute=i in(1,2,4,5,7) if not cho else i%2; s.put('gt',np.stack([chug(r0+12,round(s.d(2)*(.95 if mute else 1.3),4),int(bool(mute))),chug(r0+12,round(s.d(2)*(.95 if mute else 1.3),4),int(bool(mute)))*0]),s.at(b,i*2),.36 if mute else .44)
            s.put('gt',np.stack([chug(r0+12,round(s.d(2)*(.95 if mute else 1.3),4),int(bool(mute)))*0,chug(r0+12,round(s.d(2)*(.95 if mute else 1.3),4),int(bool(mute)))]),s.at(b,i*2)+420,.36 if mute else .44)
        for st,o,ln,g in((0,0,2,1),(3,0,1,.7),(4,12,1,.6),(6,0,2,.95),(8,0,2,.9),(10,12,1,.7),(11,0,1,.6),(12,7,2,.8),(14,12,2,.7)): s.put('ba',bass(r0+o,round(s.d(ln)*.88,4)),s.at(b,st),g)
        R=chord(c,62)
        for st in((0,3,6,10,12) if cho else (3,6,11,14)): # 통통 튀는 화음
            for n in R+[R[0]+12]: s.put('kb',pluck(n,round(s.d(2),4),1.1),s.at(b,st),.17,.3)
        if cho:
            for n in R: s.put('pad',np.stack([ssaw(n,round(s.d(16)*.985,4),e)*env(int(round(s.d(16)*.985,4)*SR),.02,.06) for e in(0,1)]),s.at(b),.10)
    HM=[[(0,2,'F#5'),(2,2,'F#5'),(4,2,'E5'),(6,4,'F#5'),(10,2,'A5'),(12,4,'F#5')],[(0,2,'E5'),(2,4,'D5'),(6,2,'B4'),(8,6,'D5'),(14,2,'B4')],[(0,2,'D5'),(2,2,'D5'),(4,2,'E5'),(6,4,'F#5'),(10,2,'D5'),(12,4,'A5')],[(0,10,'E5'),(10,2,'C#5'),(12,4,'E5')],
        [(0,2,'F#5'),(2,2,'F#5'),(4,2,'E5'),(6,4,'F#5'),(10,2,'A5'),(12,4,'B5')],[(0,4,'B5'),(4,2,'A5'),(6,2,'G5'),(8,4,'D5'),(12,4,'E5')],[(0,6,'F#5'),(6,2,'E5'),(8,4,'D5'),(12,4,'E5')],[(0,4,'E5'),(4,2,'F#5'),(6,2,'E5'),(8,2,'C#5'),(10,2,'D5'),(12,2,'E5'),(14,2,'A5')]]
    HL=[[(0,2,'D5'),(2,2,'D5'),(4,2,'B4'),(6,4,'D5'),(10,2,'F#5'),(12,4,'D5')],[(0,2,'B4'),(2,4,'B4'),(6,2,'G4'),(8,6,'B4'),(14,2,'G4')],[(0,2,'A4'),(2,2,'A4'),(4,2,'A4'),(6,4,'D5'),(10,2,'A4'),(12,4,'F#5')],[(0,10,'C#5'),(10,2,'A4'),(12,4,'C#5')],
        [(0,2,'D5'),(2,2,'D5'),(4,2,'B4'),(6,4,'D5'),(10,2,'F#5'),(12,4,'F#5')],[(0,4,'G5'),(4,2,'D5'),(6,2,'D5'),(8,4,'B4'),(12,4,'B4')],[(0,6,'D5'),(6,2,'A4'),(8,4,'A4'),(12,4,'A4')],[(0,4,'C#5'),(4,2,'C#5'),(6,2,'C#5'),(8,2,'A4'),(10,2,'A4'),(12,2,'C#5'),(14,2,'E5')]]
    VM=[[(0,2,'D5'),(3,1,'D5'),(4,2,'F#5'),(6,2,'A5'),(10,2,'F#5'),(12,2,'E5'),(14,2,'F#5')],[(0,2,'D5'),(3,1,'A4'),(4,2,'B4'),(6,4,'D5'),(12,2,'E5'),(14,2,'F#5')],[(0,2,'G5'),(3,1,'G5'),(4,2,'E5'),(6,2,'C5'),(10,2,'E5'),(12,2,'G5'),(14,2,'E5')],[(0,2,'D5'),(3,1,'B4'),(4,2,'D5'),(6,6,'G5')],
        [(0,2,'D5'),(3,1,'D5'),(4,2,'F#5'),(6,2,'A5'),(10,2,'F#5'),(12,2,'E5'),(14,2,'F#5')],[(0,2,'A5'),(3,1,'F#5'),(4,2,'D5'),(6,4,'A5'),(12,2,'B5'),(14,2,'A5')],[(0,2,'G5'),(3,1,'E5'),(4,2,'G5'),(6,4,'C6'),(12,2,'G5'),(14,2,'E5')],[(0,4,'C#5'),(4,4,'E5'),(8,4,'A5'),(12,4,'C#6')]]
    s.melody('ld',lead,8,HM,.34); s.melody('ld',lead,24,HM,.34); s.melody('ld',lead,24,HL,.2,0,.28); s.melody('ld2',marimba,8,HM,.22,12,-.25)
    s.melody('ld2',marimba,0,VM,.55); s.melody('ld2',chip,16,VM,.27); s.melody('ld2',marimba,16,VM,.32,12,.2)
    for b in(0,8,16,24): s.put('dr',CR,s.at(b),.55,-.1)
    for b in(7,15,23,31):
        for i,(st,k) in enumerate(((8,0),(9,0),(10,1),(11,1),(12,1),(13,2),(14,2),(15,2))): s.put('dr',toms[k],s.at(b,st),.55+.05*i,(k-1)*.35)
    s.duck('ba',.25,.08,(0,2)); s.duck('pad',.45,.15); s.duck('gt',.25,.08,(0,2))
    s.delay('ld',6,.4,.2); s.delay('ld2',3,.42,.24); s.reverb('ld',1.3,.22); s.reverb('ld2',1.3,.22); s.reverb('kb',1.0,.2); s.reverb('pad',1.6,.25); s.reverb('dr',.6,.13,400); s.reverb('gt',.5,.08)
    return s,s.mix(dict(dr=.82,ba=.42,gt=.60,kb=1.1,pad=1.,ld=1.3,ld2=1.15),1.3,-15.5)

def menu():
    """차고 음악: 105bpm, 느긋하고 말랑한 소리"""
    s=Song(25200,16); prog=['F','G','Em','Am','F','G','C','C']*2; add={'F':16,'G':14+7-7,'Em':14,'Am':19,'C':11}
    K,HC,SH=kick(.6)*.8,hat(.022),shaker(); rim=lambda:bp(noise(int(.09*SR)),1400,4200)*np.exp(-T(.09)*55)*.6+np.sin(2*np.pi*820*T(.09))*np.exp(-T(.09)*70)*.3
    for b in range(16):
        c=prog[b]; r0=CH[c][0]%12+36; r0=r0 if r0>=40 else r0+12; R=chord(c,57)
        for st,g in((0,.8),(7,.4),(8,.7)): s.put('dr',K,s.at(b,st),g)
        for st in(4,12): s.put('dr',rim(),s.at(b,st),.6,.1)
        for i in range(16): s.put('dr',SH if i%2 else HC,s.at(b,i),(.42,.30,.5,.30)[i%4]*.8,.3 if i%2 else -.2)
        for st,o,ln in((0,0,3),(3,0,2),(6,12,1),(8,0,3),(11,7,2),(14,12,2)): s.put('ba',bass(r0+o,round(s.d(ln)*.9,4)),s.at(b,st),.6)
        for st,ln,g in((0,6,.30),(6,4,.2),(10,6,.25)):
            for j,n in enumerate(R+[R[0]+12]): s.put('ep',epiano(n,round(s.d(ln),4)),s.at(b,st)+j*160,g,(-.3,.1,-.1,.3)[j])
        for n in R: s.put('pad',np.stack([lp(ssaw(n,round(s.d(16)*.99,4),e),1500)*env(int(round(s.d(16)*.99,4)*SR),.12,.15) for e in(0,1)]),s.at(b),.10)
    M=[[(0,3,'A5'),(3,3,'C6'),(6,4,'A5'),(12,2,'G5'),(14,2,'A5')],[(0,3,'B5'),(3,3,'D6'),(6,6,'B5')],[(0,3,'G5'),(3,3,'B5'),(6,4,'G5'),(12,2,'E5'),(14,2,'G5')],[(0,3,'A5'),(3,3,'E5'),(6,6,'C5')],
       [(0,3,'A5'),(3,3,'C6'),(6,4,'F6'),(12,2,'E6'),(14,2,'C6')],[(0,3,'D6'),(3,3,'B5'),(6,4,'G5'),(12,4,'B5')],[(0,3,'C6'),(3,3,'G5'),(6,2,'E5'),(8,4,'G5'),(12,4,'E6')],[(0,8,'C6')]]
    s.melody('me',marimba,0,M,.55,0,0,1.6); s.melody('me',bell,8,M,.24,0,.15,1.8); s.melody('me',marimba,8,M,.40,-12,-.2,1.6)
    s.duck('pad',.4,.18,(0,2)); s.delay('me',3,.45,.34); s.reverb('me',1.9,.34); s.reverb('ep',1.5,.26); s.reverb('pad',2.2,.3); s.reverb('dr',.4,.06,600)
    return s,s.mix(dict(dr=.72,ba=.42,ep=.85,pad=.9,me=1.15),1.05,-18)

# ---------- 효과음 ----------
def fit(x,peak=.89): x=x-0; return x/np.abs(x).max()*peak
def fxs():
    o={}
    def sweep(a,b,d,p=1.): t=T(d); f=a*(b/a)**((t/d)**p); return np.sin(2*np.pi*np.cumsum(f)/SR)
    t=T(1.7); n=noise(len(t)); k=t/1.7; e=np.minimum(1,t/.05)*np.exp(-np.clip(t-.25,0,9)*2.6)
    jet=(bp(n,300,1100)*1.4+bp(n,1100,4200)*np.clip(1.2-t*.9,0,1)+hp(n,5200)*.35*np.exp(-t*3))*e; b=np.sin(2*np.pi*(52*t+95*(1-np.exp(-t*9))/9))*np.exp(-t*3.6)*1.1; ris=(saw(150+520*np.minimum(1,t/.35)**.6,len(t))*.22); ris=lp(ris,2600)*np.minimum(1,t/.04)*np.exp(-t*2.8)
    o['boost']=np.tanh((jet*.9+b+ris)*1.3)*env(len(t),.004,.3)
    t=T(1.0); thud=np.sin(2*np.pi*(62*t+120*(1-np.exp(-t*30))/30))*np.exp(-t*9)*1.2; cl=sum(np.sin(2*np.pi*f*t+f)*np.exp(-t*d) for f,d in((517,11),(1093,15),(1741,19),(2689,24),(3911,30)))*.16; cr=bp(noise(len(t)),700,5200)*np.exp(-t*17)*.75
    bo=np.sin(2*np.pi*np.cumsum(230+90*np.sin(2*np.pi*8.5*t)*np.exp(-t*4)+130*np.exp(-t*7))/SR)*np.exp(-t*4.2)*np.clip((t-.07)/.03,0,1)*.42; o['crash']=np.tanh((thud+cl+cr+bo)*1.2)*env(len(t),.001,.2)
    d=.42; t=T(d); w=lambda n,at,dd=11.:np.where(t>=at,(np.sin(2*np.pi*hz(n)*(t-at))+.35*np.sin(2*np.pi*hz(n)*2*(t-at))*np.exp(-(t-at)*10)+.18*np.sin(2*np.pi*hz(n)*3.0*(t-at))*np.exp(-(t-at)*20))*np.exp(-(t-at)*dd)*np.minimum(1,(t-at)/.0015),0); o['coin']=(w(83,0,26)*.8+w(88,.065,9.5))*env(len(t),.001,.06)
    t=T(1.15); x=np.sin(2*np.pi*(58*t+110*(1-np.exp(-t*28))/28))*np.exp(-t*8)*1.2+bp(noise(len(t)),350,3000)*np.exp(-t*9)*.9; r=np.random.default_rng(9)
    for i in range(15): # 상자 조각이 튀는 소리
        a=.04+r.random()**1.5*.75; f=r.uniform(240,680); q=t-a; x+=np.where(q>0,(np.sin(2*np.pi*f*q)+.6*np.sin(2*np.pi*f*2.76*q))*np.exp(-q*48)*r.uniform(.2,.55)*(1-a),0)
    o['smash']=np.tanh(x*1.1)*env(len(t),.001,.25)
    t=T(.24); o['knock']=(np.sin(2*np.pi*(390*t+60*(1-np.exp(-t*60))/60))*np.exp(-t*26)+.5*np.sin(2*np.pi*1040*t)*np.exp(-t*42)+.25*bp(noise(len(t)),1200,5000)*np.exp(-t*90))*env(len(t),.001,.05)
    t=T(.42); f=150+260*np.exp(-t*20)+70*np.sin(2*np.pi*11*t)*np.exp(-t*8); o['ball']=(np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*8.5)+.3*np.sin(2*np.pi*np.cumsum(f*2.02)/SR)*np.exp(-t*16)+.18*bp(noise(len(t)),600,2600)*np.exp(-t*70))*env(len(t),.002,.08)
    t=T(.55); sk=bp(saw(860+140*np.sin(2*np.pi*23*t),len(t))+noise(len(t))*.6,700,2600)*np.exp(-t*13)*np.clip(t/.02,0,1)*.34; o['land']=np.tanh((np.sin(2*np.pi*(55*t+80*(1-np.exp(-t*32))/32))*np.exp(-t*11)*1.2+bp(noise(len(t)),200,900)*np.exp(-t*22)*.8+sk)*1.1)*env(len(t),.001,.12)
    t=T(.75); o['jump']=(bp(noise(len(t)),500,1700)*np.sin(np.pi*np.clip(t/.6,0,1))**1.5*.9+hp(noise(len(t)),3500)*np.sin(np.pi*np.clip(t/.45,0,1))**2*.22+sweep(260,980,.75,.8)*np.exp(-t*5)*np.minimum(1,t/.02)*.45)*env(len(t),.01,.15)
    def beep(f,d,dec): t=T(d); return lp(square(f,len(t),.5)*.5+np.sin(2*np.pi*f*t)*.8,f*5)*np.exp(-np.clip(t-d*.35,0,9)*dec)*env(len(t),.003,.06)
    o['beep']=beep(hz(76),.34,16)
    t=T(1.0); go=sum(lp(square(hz(n),len(t),.45),5200)*g for n,g in((76,.45),(83,.4),(88,.5),(92,.28))); o['go']=(go*np.exp(-np.clip(t-.38,0,9)*7)+sweep(500,2200,1.0,.5)*np.exp(-t*9)*.18)*env(len(t),.003,.12)
    d=3.0; L=int(d*SR); x=np.zeros(L); ad=lambda y,at,g:x.__setitem__(slice(int(at*SR),min(L,int(at*SR)+len(y))),x[int(at*SR):min(L,int(at*SR)+len(y))]+y[:max(0,min(L,int(at*SR)+len(y))-int(at*SR))]*g)
    for at,ln,N in((0,.13,(67,72,76)),(.15,.13,(67,72,76)),(.30,.13,(67,72,76)),(.45,.36,(72,76,79)),(.84,.17,(70,74,77)),(1.03,.17,(72,76,79)),(1.23,1.35,(76,79,84,88))):
        for n in N: ad(lead(n,ln,1.4),at,.24)
        ad(kick(.9),at,.55); ad(snare(),at,.28)
    for i,n in enumerate((84,88,91,96,100,103,108)): ad(bell(n,1.0),1.25+i*.07,.20)
    ad(crash(1.7),1.23,.55); dl=np.zeros(L); dl[int(.11*SR):]=x[:-int(.11*SR)]*.2; o['win']=np.tanh((x+dl)*1.15)*env(L,.003,.35)
    x=np.zeros(int(.5*SR)); L=len(x)
    for at,n in((0,79),(.075,84)): y=bell(n,.42)+.4*pluck(n,.42,1.6); a=int(at*SR); x[a:a+len(y)]+=y[:L-a]
    o['up']=x*env(L,.001,.08)
    t=T(.8); o['ram']=np.tanh((np.sin(2*np.pi*(68*t+150*(1-np.exp(-t*26))/26))*np.exp(-t*8)*1.4+bp(noise(len(t)),300,2400)*np.exp(-t*14)+sum(np.sin(2*np.pi*f*t)*np.exp(-t*d) for f,d in((431,13),(977,18),(1531,22),(2411,30)))*.2)*1.35)*env(len(t),.001,.2)
    L=int(1.5*SR); x=np.zeros(L)
    for i,n in enumerate((76,79,83,88,91,95,100)): y=bell(n,.9); a=int(i*.062*SR); m=min(len(y),L-a); x[a:a+m]+=y[:m]*(.55+.06*i)
    y=hp(noise(L),7000)*np.exp(-T(1.5)*4)*np.minimum(1,T(1.5)/.3)*.12; o['unlock']=(x+y)*env(L,.001,.3)
    t=T(.09); o['click']=(np.sin(2*np.pi*(620*t+260*(1-np.exp(-t*90))/90))*np.exp(-t*55)+.2*hp(noise(len(t)),3000)*np.exp(-t*300))*env(len(t),.0008,.02)
    return o
PEAK=dict(boost=.8,crash=.85,coin=.5,smash=.85,knock=.7,ball=.75,land=.7,jump=.55,beep=.5,go=.55,win=.8,up=.5,ram=.88,unlock=.6,click=.5)

def save(name,X,kbps):
    X=np.atleast_2d(X); a=np.round(np.clip(X.T,-1,1)*32767).astype('<i2'); os.makedirs(OUT,exist_ok=True)
    subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac',str(X.shape[0]),'-i','-','-c:a','libmp3lame','-b:a',f'{kbps}k','-compression_level','0','-map_metadata','-1',f'{OUT}/{name}.mp3'],input=a.tobytes(),check=True)
    print(name,round(X.shape[1]/SR,3),'초',os.path.getsize(f'{OUT}/{name}.mp3'),'바이트')
if __name__=='__main__':
    W=sys.argv[1:]; pad=int(.1*SR)
    for n,f,k in(('menu',menu,72),('race1',race1,80),('race2',race2,80)):
        if not W or n in W: s,X=f(); cache.clear(); print(n,'되풀이 길이',s.N/SR); np.save(f'/tmp/{n}.npy',X.astype(np.float32)) if os.environ.get('KEEP') else 0; save(n,np.concatenate([X[:,-pad:],X,X[:,:pad]],1),k)
    F=fxs()
    for n,x in F.items():
        if not W or n in W: save(n,fit(x,PEAK[n]),64)
