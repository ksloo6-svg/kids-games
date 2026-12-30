"""퍼즐 음악과 효과음을 처음부터 만든다 (외부 소리 없음). 악기와 섞는 도구는 racing/tools/sounds.py의 것을 쓴다.
   python puzzle/tools/sounds.py [이름...]  →  puzzle/snd/*.mp3   (numpy·scipy·ffmpeg 필요)
   음악은 앞뒤로 .1초씩 겹쳐 담는다. 되풀이 길이는 js/sound.js의 LOOP에 적는다."""
import importlib.util,os,sys
import numpy as np
HERE=os.path.dirname(os.path.abspath(__file__))
sp=importlib.util.spec_from_file_location('racing_sounds',os.path.join(HERE,'../../racing/tools/sounds.py'));R=importlib.util.module_from_spec(sp);sp.loader.exec_module(R)
R.OUT=os.path.join(HERE,'../snd')
from numpy import sin,exp,pi
SR,T,env,bell,marimba,pluck,epiano,bass,hz,CH,chord,bp,hp,lp,noise,shaker,kick=(getattr(R,k) for k in 'SR T env bell marimba pluck epiano bass hz CH chord bp hp lp noise shaker kick'.split())
Song=R.Song

def soft(s,prog,step,lo=60):  # 부드러운 화음 받침
    for b,c in enumerate(prog):
        for i,n in enumerate(chord(c,lo)):s.put('ep',epiano(n,round(s.d(15),4)),s.at(b)+i*260,.20,(-.25,0,.25)[i])
        s.put('ba',np.sin(2*pi*hz(CH[c][0]%12+36)*T(s.d(7.5)))*exp(-T(s.d(7.5))*1.2)*env(int(s.d(7.5)*SR),.01,.1),s.at(b),.55)
        s.put('ba',np.sin(2*pi*hz(CH[c][0]%12+(43 if step else 36))*T(s.d(7.5)))*exp(-T(s.d(7.5))*1.5)*env(int(s.d(7.5)*SR),.01,.1),s.at(b,8),.42)

def pick():
    """고르는 화면: 92bpm, 오르골 같은 느긋한 곡"""
    s=Song(28760,16);prog=['C','Am','F','G','C','Em','F','G','F','G','Em','Am','F','G','C','C'];soft(s,prog,0)
    for b,c in enumerate(prog):
        A=chord(c,72);A=A+[A[0]+12]
        for i,k in enumerate((0,2,1,3,2,1,2,1)):s.put('ar',marimba(A[k]-12,round(s.d(3),4)),s.at(b,i*2),.30 if i%4==0 else .19,.4*np.sin(i*2.1))
        for st in(4,12):s.put('dr',shaker(),s.at(b,st),.16,.2)
    M=[[(0,4,'G5'),(4,4,'E5'),(8,6,'C5'),(14,2,'D5')],[(0,4,'E5'),(4,4,'A5'),(8,8,'G5')],[(0,4,'A5'),(4,4,'F5'),(8,6,'C5'),(14,2,'E5')],[(0,12,'D5')],
       [(0,4,'G5'),(4,4,'E5'),(8,6,'C5'),(14,2,'D5')],[(0,4,'E5'),(4,4,'G5'),(8,8,'B5')],[(0,4,'A5'),(4,4,'G5'),(8,4,'F5'),(12,4,'A5')],[(0,12,'G5')],
       [(0,6,'A5'),(6,2,'G5'),(8,4,'A5'),(12,4,'C6')],[(0,6,'B5'),(6,2,'A5'),(8,8,'G5')],[(0,6,'G5'),(6,2,'E5'),(8,4,'G5'),(12,4,'B5')],[(0,12,'A5')],
       [(0,4,'F5'),(4,4,'A5'),(8,4,'C6'),(12,4,'A5')],[(0,4,'G5'),(4,4,'F5'),(8,4,'E5'),(12,4,'D5')],[(0,12,'C5')],[(8,2,'G5'),(10,2,'A5'),(12,4,'G5')]]
    s.melody('ld',bell,0,M,.34);s.reverb('ld',2.0,.4);s.reverb('ar',1.4,.25);s.delay('ld',6,.35,.18)
    return s,s.mix(dict(ep=1.,ba=.8,ar=.9,ld=1.2,dr=.6),1.0,-19)

def play():
    """맞추는 동안: 112bpm, 통통 튀지만 바쁘지 않은 곡"""
    s=Song(23624,16);prog=['F','C','Dm','C','F','C','G','C','Am','F','C','G','F','C','G','C'];K=kick(.7)
    for b,c in enumerate(prog):
        r=CH[c][0]%12+36;r=r if r>=40 else r+12
        for st,o in((0,0),(6,0),(8,7),(12,0)):s.put('ba',pluck(r+o,round(s.d(3),4),.6),s.at(b,st),.7)
        A=chord(c,60)
        for st in(4,12):
            for i,n in enumerate(A):s.put('ch',marimba(n,round(s.d(3),4)),s.at(b,st),.26,(-.3,0,.3)[i])
        for i in range(8):s.put('dr',shaker(),s.at(b,i*2),.26 if i%2 else .13,.15)
        s.put('dr',K,s.at(b),.42);s.put('dr',K,s.at(b,8),.30)
    M=[[(0,2,'A5'),(2,2,'C6'),(4,4,'A5'),(8,2,'F5'),(10,2,'G5'),(12,4,'A5')],[(0,2,'G5'),(2,2,'E5'),(4,8,'C5')],[(0,2,'F5'),(2,2,'A5'),(4,4,'F5'),(8,2,'D5'),(10,2,'E5'),(12,4,'F5')],[(0,2,'E5'),(2,2,'G5'),(4,8,'E5')],
       [(0,2,'A5'),(2,2,'C6'),(4,4,'A5'),(8,2,'F5'),(10,2,'G5'),(12,4,'A5')],[(0,2,'G5'),(2,2,'E5'),(4,4,'C5'),(8,4,'E5')],[(0,2,'D5'),(2,2,'E5'),(4,2,'F5'),(6,2,'G5'),(8,4,'B5'),(12,4,'G5')],[(0,8,'C6')],
       [(0,4,'E5'),(4,2,'A5'),(6,6,'C6'),(12,4,'B5')],[(0,4,'A5'),(4,2,'F5'),(6,6,'A5')],[(0,4,'G5'),(4,2,'E5'),(6,6,'G5'),(12,4,'A5')],[(0,4,'G5'),(4,8,'D5')],
       [(0,2,'F5'),(2,2,'G5'),(4,4,'A5'),(8,2,'A5'),(10,2,'G5'),(12,4,'F5')],[(0,2,'E5'),(2,2,'F5'),(4,8,'G5')],[(0,2,'F5'),(2,2,'E5'),(4,4,'D5'),(8,4,'G5'),(12,4,'B4')],[(0,8,'C5'),(12,4,'C5')]]
    s.melody('ld',lambda n,d:pluck(n,d,1.5)*.6+bell(n,d)*.45,0,M,.42);s.reverb('ld',1.3,.24);s.reverb('ch',1.,.2);s.delay('ld',3,.3,.14)
    return s,s.mix(dict(ba=.8,ch=1.,dr=.9,ld=1.25),1.0,-19)

def fxs():
    o={}
    def seq(d,notes,ins=bell,ln=.9):
        L=int(d*SR);x=np.zeros(L)
        for at,n,g in notes:y=ins(n,ln);a=int(at*SR);m=min(len(y),L-a);x[a:a+m]+=y[:m]*g
        return x*env(L,.001,.12)
    t=T(.2);o['grab']=np.sin(2*pi*(300*t+230*t*t*4))*exp(-t*17)*env(len(t),.002,.04)+.12*bp(noise(len(t)),900,3000)*exp(-t*70)            # 뽁
    t=T(.24);o['drop']=np.sin(2*pi*(170*t+110*(1-exp(-t*30))/30))*exp(-t*19)*env(len(t),.002,.05)                                           # 톡
    x=seq(.9,[(.045,84,.6),(.115,91,.7)]);t=T(.9);o['snap']=x+np.sin(2*pi*(150*t+160*(1-exp(-t*40))/40))*exp(-t*22)*.75+.25*hp(noise(len(t)),3500)*exp(-t*120)  # 딱! 딩동
    o['bring']=seq(.55,[(0,79,.5),(.08,83,.5),(.16,86,.5)],marimba,.35)
    o['choose']=seq(1.1,[(0,76,.6),(.07,79,.6),(.14,84,.7),(.21,88,.8)])
    o['hello']=seq(1.2,[(0,72,.7),(.16,79,.7),(.32,84,.9)])
    o['tick']=seq(.14,[(0,84,1.)],marimba,.13)
    w=[(0,72,.6),(.14,76,.6),(.28,79,.6),(.42,84,.9),(.74,81,.7),(.90,84,.7),(1.06,88,1.)]+[(1.1+i*.075,n,.32) for i,n in enumerate((91,96,100,103,108))]
    x=seq(2.9,w,bell,1.5)+.55*seq(2.9,[(a,n-12,g) for a,n,g in w[:7]],lambda n,d:pluck(n,d,1.4),1.2)
    for n in(60,64,67,72):x+=.22*seq(2.9,[(1.06,n,1.)],epiano,1.8)
    o['win']=x
    d=1.35;t=T(d);n=len(t);k=t/d;f=(150+95*np.sin(pi*np.clip(k*1.25,0,1))**.8-45*k)*(1+.035*sin(2*pi*27*t)+.02*sin(2*pi*6*t));ph=np.cumsum(f)/SR   # 귀여운 공룡 소리: 크아앙
    v=2*(ph%1)-1+.5*(2*((ph*.5)%1)-1)+.35*bp(noise(n),300,2200);op=np.sin(pi*np.clip(k*1.1,0,1))**.6
    y=bp(v,380,900)*1.3+bp(v,1000,1900)*op*.9+lp(v,320)*.7;o['roar']=np.tanh(y*1.4)*np.minimum(1,t/.06)*np.clip((1-k)/.35,0,1)**1.3*(.8+.2*sin(2*pi*27*t))
    # 브라키오: 길고 부드러운 "우우웅~"  /  트리케라톱스: 짧게 두 번 "뿌! 뿌우~"
    def voice(d,f,growl,br):
        t=T(d);n=len(t);ph=np.cumsum(f(t/d)*(1+.012*sin(2*pi*5.5*t)+growl*sin(2*pi*31*t)))/SR;y=sum(sin(2*pi*h*ph)*g for h,g in((1,1.),(2,.62),(3,.34),(4,.16),(5,.09)));return y+br*bp(noise(n),300,1500)*np.abs(y)
    d=1.7;t=T(d);o['brachio']=voice(d,lambda k:185+120*np.sin(pi*np.clip(k*1.05,0,1))**1.2,0,.18)*env(len(t),.18,.7)
    a=voice(.26,lambda k:255+70*k,.03,.4)*env(len(T(.26)),.02,.08);b=voice(.8,lambda k:290+70*np.sin(pi*k)-60*k,.03,.4)*env(len(T(.8)),.03,.4);x=np.zeros(len(T(1.25)));x[:len(a)]+=a;i=int(.36*SR);x[i:i+len(b)]+=b;o['tricera']=np.tanh(x*.9)
    t=T(.3);n=len(t);o['balloon']=.9*bp(noise(n),700,4200)*exp(-t*75)+.35*bp(noise(n),250,900)*exp(-t*32)+.8*np.sin(2*pi*(520*t-600*t*t))*exp(-t*24)*env(n,.001,.05)   # 풍선이 '퐁' (놀라지 않게 부드럽게)
    return o
PEAK=dict(grab=.6,drop=.5,snap=.8,bring=.45,choose=.6,hello=.6,tick=.35,win=.8,roar=.7,brachio=.6,tricera=.6,balloon=.6)
if __name__=='__main__':
    W=sys.argv[1:];pad=int(.1*SR)
    for n,f in(('pick',pick),('play',play)):
        if not W or n in W:s,X=f();R.cache.clear();print(n,'되풀이 길이',round(s.N/SR,6));R.save(n,np.concatenate([X[:,-pad:],X,X[:,:pad]],1),64)
    for n,x in fxs().items():
        if not W or n in W:R.save(n,R.fit(x,PEAK[n]),64)
