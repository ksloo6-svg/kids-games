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
    def at(d,*xs):   # (시작, 소리) 여러 개를 한 줄에 놓기
        x=np.zeros(int(d*SR)+1)
        for i,y in xs:i=int(i*SR);y=y[:len(x)-i];x[i:i+len(y)]+=y
        return x
    def say(d,f,growl,br,a=.03,r=.2):return voice(d,f,growl,br)*env(len(T(d)),a,r)
    # 공룡: 스피노 "크르르앙", 스테고 "뿌우우", 프테라노돈 "끼룩 끼루룩"
    o['spino']=np.tanh(1.5*at(1.6,(0,say(.5,lambda k:150+30*k,.10,.5,.05,.12)),(.42,say(1.05,lambda k:175+130*np.sin(pi*np.clip(k*1.2,0,1))-40*k,.05,.45,.04,.5))))
    o['stego']=say(1.4,lambda k:215+50*np.sin(pi*k)-30*k,0,.22,.12,.5)
    o['pterry']=at(1.25,(0,say(.2,lambda k:720+420*np.sin(pi*k),0,.12,.02,.07)),(.3,say(.18,lambda k:760+400*np.sin(pi*k),0,.12,.02,.06)),(.5,say(.5,lambda k:800+460*np.sin(pi*k)-160*k,0,.12,.02,.22)))
    # 자동차: 소방차 "삐뽀삐뽀", 경찰차 "애앵 애앵", 스쿨버스 "빵 빵빵", 포클레인 "부릉 덜컹"
    def tone(n,d,g=(1,.45,.3,.12)):t=T(d);return sum(sin(2*pi*hz(n)*(h+1)*t)*q for h,q in enumerate(g))*env(len(t),.015,.05)
    o['siren']=at(1.95,*[(i*.23,tone(79 if i%2==0 else 74,.24)) for i in range(8)])
    o['police']=at(1.9,*[(i*.6,say(.62,lambda k:560+420*np.sin(pi*k)**1.2,0,.02,.03,.08)*.9) for i in range(3)])
    hn=lambda d:tone(65,d,(1,.6,.5,.3,.18))+tone(69,d,(1,.6,.5,.3,.18));o['horn']=at(1.3,(0,hn(.34)),(.52,hn(.16)),(.74,hn(.42)))
    t=T(1.0);k=t/1.;eng=np.tanh(2*sin(2*pi*np.cumsum(48+40*np.sin(pi*k))/SR)+.7*sin(2*pi*np.cumsum(96+80*np.sin(pi*k))/SR))*(.7+.3*sin(2*pi*15*t))*env(len(t),.05,.3)
    t2=T(.4);cl=(sin(2*pi*310*t2)+.6*sin(2*pi*523*t2)+.4*sin(2*pi*871*t2))*exp(-t2*16)+.8*sin(2*pi*(110*t2-60*t2*t2))*exp(-t2*14);o['digger']=at(1.7,(0,eng*.8),(.95,cl*.8),(1.2,cl))
    # 할로윈: 무섭지 않고 웃긴 소리. 호박 "하하하", 유령 "우~우우", 고양이 "야옹", 박쥐 "찍찍 푸드덕", 좀비 "으어~?", 드라큘라 "음하하"
    ha=lambda f,d=.17:bp(say(d,lambda k:f*(1.08-.2*k),0,.5,.02,.07),300,2600)
    o['pumpkin']=at(1.4,*[(i*.2,ha(f)) for i,f in enumerate((300,330,360,330,300,270))])
    o['ghost']=at(1.8,(0,say(.6,lambda k:420+160*np.sin(pi*k),0,.10,.1,.2)),(.62,say(1.1,lambda k:400+260*np.sin(pi*np.clip(k*1.1,0,1)),0,.10,.12,.5)))
    m=say(.85,lambda k:520+300*np.sin(pi*np.clip(k*1.25,0,1))**.8-120*k,0,.06,.07,.3);km=np.linspace(0,1,len(m));o['meow']=at(1.0,(0,bp(m,350,1300)*(1-km)*1.3+bp(m,900,3200)*np.sin(pi*km)*1.2+m*.25))
    fl=lambda:bp(noise(int(.09*SR)),200,1400)*np.hanning(int(.09*SR));ch=lambda f:say(.09,lambda k:f+500*np.sin(pi*k),0,.05,.01,.04)
    o['bat']=at(1.3,(0,ch(1500)),(.13,ch(1650)),(.34,ch(1550)),(.46,ch(1750)),*[(.62+i*.105,fl()*2.2) for i in range(6)])
    o['zombie']=np.tanh(1.3*at(1.6,(0,say(.7,lambda k:165+25*np.sin(pi*k),.03,.35,.08,.2)),(.72,say(.8,lambda k:160+130*k*k,.03,.35,.06,.25))))
    o['dracula']=at(1.8,(0,say(.42,lambda k:190+20*k,0,.15,.05,.1)),*[(.5+i*.22,ha(f,.2)) for i,f in enumerate((235,260,235,215,200))])
    # 우주: 로켓 "쓔우웅", 우주비행사 "삐빅 야호", 비행접시 "위용위용", 외계인 "뾰로롱 뿅", 로봇 "삐뽀삐삐", 고리 행성 "반짝반짝"
    t=T(1.9);n=len(t);k=t/1.9;o['rocket']=at(1.9,(0,(.9*lp(noise(n),900)*(.35+.65*np.sin(pi*np.clip(k*1.05,0,1)))+.5*sin(2*pi*np.cumsum(110+520*k**1.6)/SR)*np.sin(pi*k)**.7)*env(n,.12,.6)))
    o['astro']=at(1.7,(0,tone(88,.09,(1,.2))),(.13,tone(88,.09,(1,.2))),(.42,say(.3,lambda k:430+90*k,0,.12,.03,.05)),(.72,say(.75,lambda k:620+80*np.sin(pi*k)-90*k,0,.12,.03,.35)))
    t=T(1.9);k=t/1.9;o['ufo']=sin(2*pi*np.cumsum(620+190*sin(2*pi*3.2*t)+160*np.sin(pi*k))/SR)*env(len(t),.15,.5)*.8+.25*sin(2*pi*np.cumsum(1240+380*sin(2*pi*3.2*t))/SR)*env(len(t),.2,.6)
    o['alien']=at(1.6,*[(i*.09,say(.11,lambda k,f=f:f*(1+.35*k),0,.05,.01,.04)) for i,f in enumerate((420,560,480,700,610,840))],(.72,say(.32,lambda k:520+500*k,0,.05,.02,.1)),(1.1,say(.4,lambda k:900-420*k,0,.05,.02,.18)))
    sq=lambda n_,d:np.tanh(3*sin(2*pi*hz(n_)*T(d)))*env(len(T(d)),.006,.03);o['robot']=at(1.6,(0,sq(76,.13)),(.18,sq(71,.13)),(.36,sq(79,.1)),(.5,sq(79,.1)),(.78,sq(72,.12)),(.94,sq(76,.12)),(1.1,sq(84,.3)))
    o['twinkle']=seq(1.9,[(i*.1,n_,.5+.04*i) for i,n_ in enumerate((76,79,83,88,86,91,95,100))]+[(.95,103,.4),(1.1,100,.35)],bell,1.2)
    # 동물: 사자 "어흥", 코끼리 "뿌우우", 기린 "음~ 냠냠", 악어 "크르르 딱딱", 원숭이 "우끼끼", 판다 "아삭아삭 음~"
    o['lion']=np.tanh(1.5*at(1.5,(0,say(.35,lambda k:190+40*k,.05,.4,.05,.1)),(.33,say(1.1,lambda k:215+80*np.sin(pi*np.clip(k*1.6,0,1))-70*k,.09,.55,.04,.6))))
    m=say(1.35,lambda k:330+330*np.sin(pi*np.clip(k*1.15,0,1))**.7+30*sin(2*pi*5*k),.03,.25,.05,.4);o['elephant']=np.tanh(1.6*(bp(m,400,2600)+.5*m))
    nom=lambda f:say(.16,lambda k:f+60*np.sin(pi*k),0,.3,.03,.07);o['giraffe']=at(1.7,(0,say(.7,lambda k:300+70*np.sin(pi*k),0,.06,.12,.25)),(.8,nom(280)),(1.02,nom(310)),(1.24,nom(280)))
    ck=lambda:(bp(noise(int(.09*SR)),900,3200)*1.6+sin(2*pi*330*T(.09)[:int(.09*SR)]))*exp(-np.arange(int(.09*SR))/SR*60);o['croc']=at(1.5,(0,np.tanh(1.4*say(.75,lambda k:120+35*np.sin(pi*k),.12,.6,.08,.25))),(.82,ck()),(1.02,ck()),(1.22,ck()))
    o['monkey']=at(1.5,(0,say(.24,lambda k:430+160*k,0,.12,.03,.05)),*[(.3+i*.17,say(.14,lambda k,f=f:f+420*np.sin(pi*k),0,.12,.015,.05)) for i,f in enumerate((820,900,860,980,900))])
    cr=lambda g=1.:g*bp(noise(int(.13*SR)),1500,5200)*exp(-np.arange(int(.13*SR))/SR*32)*(.6+.4*np.sign(sin(2*pi*58*np.arange(int(.13*SR))/SR)));o['panda']=at(1.8,(0,cr(1.1)),(.2,cr(.8)),(.42,cr(1.)),(.62,cr(.7)),(.95,say(.75,lambda k:270+90*np.sin(pi*k),0,.06,.1,.3)*.6))
    return o
PEAK=dict(grab=.6,drop=.5,snap=.8,bring=.45,choose=.6,hello=.6,tick=.35,win=.8,roar=.7,brachio=.6,tricera=.6,balloon=.6,
  spino=.65,stego=.6,pterry=.42,siren=.42,police=.42,horn=.45,digger=.6,pumpkin=.55,ghost=.5,meow=.55,bat=.45,zombie=.55,dracula=.55,
  rocket=.55,astro=.5,ufo=.38,alien=.45,robot=.32,twinkle=.5,lion=.65,elephant=.5,giraffe=.55,croc=.6,monkey=.45,panda=.5)
if __name__=='__main__':
    W=sys.argv[1:];pad=int(.1*SR)
    for n,f in(('pick',pick),('play',play)):
        if not W or n in W:s,X=f();R.cache.clear();print(n,'되풀이 길이',round(s.N/SR,6));R.save(n,np.concatenate([X[:,-pad:],X,X[:,:pad]],1),64)
    for n,x in fxs().items():
        if not W or n in W:R.save(n,R.fit(x,PEAK[n]),64)
