"""Synthesised score, ambience and effects + voices -> audio_<lang>.wav. Everything is generated here, no samples."""
import json,os,sys
import numpy as np
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
from scipy.io import wavfile
H=os.path.dirname(os.path.abspath(__file__));V=os.environ.get('VOICE',H+'/voice');OUT=os.environ.get('OUT',H)
SR=44100;TL=json.load(open(H+'/src/timeline.json'));N=int((TL['total']+.5)*SR);rg=np.random.default_rng(5)
S={s['id']:s for s in TL['shots']};C={c['id']:(s['start']+c['t0'],s['start']+c['t1']) for s in TL['shots'] for c in s['cues']}
mus=np.zeros((N,2));fx=np.zeros((N,2));wet=np.zeros((N,2))
def add(b,t,x,g=1,p=0,send=0):
    i=int(t*SR)
    if i<0:x=x[-i:];i=0
    x=x[:max(0,N-i)]
    if x.ndim==1:x=np.stack([x*np.sqrt(.5*(1-p)),x*np.sqrt(.5*(1+p))],1)
    b[i:i+len(x)]+=x*g
    if send:wet[i:i+len(x)]+=x*g*send
def flt(x,k,f,o=2):return sosfilt(butter(o,f,k,fs=SR,output='sos'),x,axis=0)
T=lambda d:np.arange(int(d*SR))/SR
def env(n,a,r):e=np.ones(n);a=min(int(a*SR),n//2);r=min(int(r*SR),n//2);e[:a]=np.sin(np.linspace(0,np.pi/2,a))**2;e[n-r:]=np.cos(np.linspace(0,np.pi/2,r))**2;return e
noise=lambda d:rg.standard_normal(int(d*SR))
hz=lambda m:440*2**((m-69)/12)
def pad(ms,d,cut=900,a=2,r=2.5):
    t=T(d);o=np.zeros((len(t),2))
    for m in ms:
        for k in range(5):
            f=hz(m)*(1+(k-2)*.0022);ph=2*np.pi*f*t+rg.random()*6.28+.6*np.sin(2*np.pi*.17*t+k);x=sum(np.sin(ph*h)/h**1.35 for h in range(1,8));p=(k-2)/2.5;o[:,0]+=x*(1-p);o[:,1]+=x*(1+p)
    return flt(o,'low',cut)*env(len(t),a,r)[:,None]/(len(ms)*6)
def choir(ms,d,a=2,r=3):
    x=pad(ms,d,3500,a,r);return flt(x,'band',[500,900])*1.6+flt(x,'band',[1000,1400])*.9+flt(x,'low',400)*.5
def box(m,d=2.6,b=1):t=T(d);f=hz(m);return (np.sin(2*np.pi*f*t)*np.exp(-t*2.1)+.4*np.sin(2*np.pi*f*3.01*t)*np.exp(-t*5)+.18*np.sin(2*np.pi*f*6.2*t)*np.exp(-t*11)*b)*.5
def piano(m,d=4):
    t=T(d);f=hz(m);x=sum(np.sin(2*np.pi*f*h*np.sqrt(1+.0004*h*h)*t+h)*np.exp(-t*(.7+.55*h))/h**1.1 for h in range(1,9));x[:200]*=np.linspace(0,1,200);return x*.4
def bell(m,d=7):t=T(d);f=hz(m);return sum(a*np.sin(2*np.pi*f*r*t)*np.exp(-t*q) for r,a,q in[(.5,.6,.35),(1,1,.5),(1.19,.6,.8),(1.5,.4,1),(2,.5,1.3),(2.74,.3,2),(4.1,.15,3)])*.4*np.minimum(1,t*300)
def thump(f=55,d=.6,g=1):t=T(d);return np.sin(2*np.pi*(f*t+f*.9*(1-np.exp(-t*22))/22))*np.exp(-t*8)+flt(noise(d),'low',500)*np.exp(-t*38)*.8*g
def heart(t0,t1,b0=60,b1=None,g=.7):
    t=t0
    while t<t1:
        k=(t-t0)/(t1-t0);add(fx,t,thump(46,.35,.2),g,0,.05);add(fx,t+.2,thump(40,.35,.2),g*.65);t+=60/(b0+((b1 or b0)-b0)*k)
def ring(d,f=6200):t=T(d);return (np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*(f+7)*t)+.3*np.sin(2*np.pi*f*1.5*t))*env(len(t),.05,d*.7)
def wind(d,f=420,g=1):
    x=np.stack([noise(d),noise(d)],1);t=T(d);l=flt(x,'band',[f*.4,f*1.5]);h=flt(x,'band',[f*1.5,f*3]);m=.5+.5*np.sin(2*np.pi*.11*t+1)*np.sin(2*np.pi*.047*t);return (l+h*m[:,None]*.6)*env(len(t),1.5,1.5)[:,None]
def whoosh(d=1.2,up=True):
    x=noise(d);t=T(d);o=sum(flt(x,'band',[f,f*1.7])*np.exp(-((t/d-(i/6 if up else 1-i/6))**2)*22) for i,f in enumerate([200,350,600,1000,1700,2900,4500]));return o*np.sin(np.pi*t/d)
def whisper(d,seed):
    q=np.random.default_rng(seed);n=int(d*SR);x=q.standard_normal(n);o=np.zeros(n);i=0
    while i<n-6000:
        l=int(q.uniform(.05,.17)*SR);l=min(l,n-i);s=x[i:i+l];
        if q.random()<.35:y=flt(s,'band',[3800,8000])*.7
        else:
            f1=q.uniform(400,900);f2=q.uniform(1100,2500);y=flt(s,'band',[f1*.8,f1*1.25])*1.6+flt(s,'band',[f2*.85,f2*1.15])*1.5+flt(s,'band',[2900,3700])*.4
        o[i:i+l]+=y*np.hanning(l);i+=l+int(q.uniform(0,.05)*SR)
        if q.random()<.13:i+=int(q.uniform(.15,.5)*SR)
    return o
def step(w=False):d=.22;t=T(d);x=thump(95 if w else 130,d,1.6)*.5+flt(noise(d),'band',[900,2600])*np.exp(-t*60)*.35;return x
def creak(d=.7):t=T(d);f=150+60*np.sin(2*np.pi*1.4*t)+rg.random()*60;p=np.cumsum(f)/SR;x=((p%1)<.12)*1.0;return flt(x-x.mean(),'band',[400,1800])*env(len(t),.1,.3)*(.5+.5*np.sin(2*np.pi*3*t))
def tick(hi):t=T(.06);return flt(noise(.06),'band',[2500,6000] if hi else [1600,4000])*np.exp(-t*110)
def sting(ms,d=4):t=T(d);x=sum(piano(m,d) for m in ms);return x+thump(38,d if d<2 else 2,1.5)[:len(t)].repeat(1).copy().__class__(0) if False else x
def riser(d):t=T(d);x=flt(noise(d),'high',900)*(t/d)**3+np.sin(2*np.pi*(90*t+140*t**2/d/2))*(t/d)**2*.5;return x
def clock(a,b,g=.09):
    t=a;k=0
    while t<b:add(fx,t,tick(k%2),g,-.4,.4);t+=.5;k+=1
def crackle(a,b,g=.12):
    for t in rg.uniform(a,b,int((b-a)*5)):l=rg.uniform(.004,.02);x=flt(noise(.05),'high',1500)*np.exp(-T(.05)/l);add(fx,t,x,g*rg.random(),.5)
L=lambda s:(S[s]['start'],S[s]['end'])
# city
a,b=L('city');add(fx,0,wind(b+2,380),.10);add(mus,.3,pad([38,45,50,53],b+1,700,3,3),.55,send=.3)
for t,m in[(1.6,50),(5.4,50),(9.2,50)]:add(fx,t,bell(m),.23,.15,.8)
for i,m in enumerate([74,77,81,80,77,74,73,69,74,77,82,81]):add(mus,2.2+i*.85,box(m),.16,(i%3-1)*.3,.7)
for i in range(14):add(fx,1+i*.47,step(),.12,-.3+i*.02,.5)
for i in range(18):
    for o in(0,.13):add(fx,4+i*.42+o,flt(noise(.05),'band',[700,1500])*np.exp(-T(.05)*90),.16*np.exp(-i*.08),.7-i*.06,.7)
# dream
a,b=L('void');add(mus,a-.3,pad([26,33,39,40],b-a+.3,420,2,1),.9);add(mus,a,choir([62,63,69],b-a,4,1.5),.16,send=.6)
for i in range(7):add(fx,a+.2+i*.5,whisper(b-a-1.2-i*.5,i+10)*env(int((b-a-1.2-i*.5)*SR),2,2),.075,[-.9,.9,-.5,.5,0,-.7,.7][i],.55)
heart(a+.2,C['t2'][0]-.3,72,80);heart(C['t3'][0]-.4,b-.2,70,118,.75);add(fx,a+.3,ring(4),.018);add(fx,a,whoosh(1.6),.5,0,.4)
m=C['n1'];hit=m[0]+(m[1]-m[0])*.55;add(fx,hit-.35,whoosh(.55),.9,-.6);add(fx,hit+.2,thump(60,1,2),1.0,0,.5);add(fx,hit+.2,ring(3.2,7100),.05,0,.3)
for f in(3100,4270,5333):add(fx,hit+.18,np.sin(2*np.pi*f*T(1.2))*np.exp(-T(1.2)*5),.09,.2,.6)
t=C['t4'][0]
for i in range(16):add(fx,t+.5+i*.11+(i//4)*.25,np.sign(np.sin(2*np.pi*2050*T(.06)))*env(int(.06*SR),.004,.01),.035,.35,.5)
add(fx,b-3.2,riser(3.2),.35,0,.3)
# room bed
ra,rb=L('wake')[0],L('mirror')[1];add(fx,b,thump(50,1.2,2),.9,0,.6);clock(ra+1,rb);crackle(ra+1,rb)
add(fx,ra,wind(rb-ra,260),.045);add(fx,ra,ring(4.5,5600),.02)
for s,ch in[('wake',[38,45,53]),('desk',[36,43,51,55]),('fall',[34,41,49]),('look',[38,45,52,53])]:p,q=L(s);add(mus,p,pad(ch,q-p+1.5,520,1.5,2),.6,send=.2)
for i,(q,m) in enumerate([(1,74),(2.6,77),(4.2,76),(7.4,69)]):add(mus,L('wake')[0]+q,piano(m-12),.13,0,.7)
p,q=L('desk')
for i,m in enumerate([62,65,63,70,69,62,65,68]):
    if p+1+i*2<C['t6'][0]-1:add(mus,p+1+i*2,piano(m),.10,(i%2-.5)*.4,.7)
def stab(t,g=.5):
    for m in(26,38,39,44,50):add(mus,t,piano(m,5),g*.55,0,.5)
    add(fx,t,thump(42,1.5,1),g*1.3,0,.4)
stab(C['t6'][0]-.2)
p,q=L('moon');add(mus,p,pad([33,40,45,48],q-p+1.5,650,2,2),.65);add(mus,p+(q-p)*.25,choir([57,64,69,72,76],(q-p)*.75+1.5,3.5,2),.34,send=.7)
for i,m in enumerate([81,84,88,87,84]):add(mus,p+(q-p)*.45+i*.8,box(m),.12,(i%3-1)*.4,.8)
p,q=L('fall');h=C['n7'][1]+.35;add(fx,p+.3,creak(),.12,0,.3)
for i in range(5):add(fx,p+.7+i*.55,step(True),.35,0,.3)
add(fx,h-.45,creak(.5),.2);add(fx,h,thump(62,.8,2.2),1.3,0,.5);add(fx,h+.02,flt(noise(.3),'band',[300,1200])*np.exp(-T(.3)*18),.8,0,.4);add(fx,h+.15,creak(.6),.2,0,.3)
p,q=C['n10'];t=p-.2
while t<C['n11'][0]:add(fx,t,flt(noise(.05),'band',[1800,3200])*np.exp(-T(.05)*80)+np.sin(2*np.pi*1900*T(.05))*np.exp(-T(.05)*90)*.5,.16,-.3,.4);t+=.166
crackle(C['n11'][0]-.2,L('look')[1],.4)
p,q=L('mirror');add(mus,p,pad([38,41,45,52],q-p,600,2,.8),.6);stab(C['t8'][0]-.2,.3);e=C['t9'][0];add(fx,e-1.4,riser(1.3),.3,0,.3);stab(e-.12,.75);heart(e+.8,q,96,64,.45)
# memories: a warm waltz on piano and music box
p,q=L('mem');cues=[p]+[C[k][0]-.75 for k in('n15','n16','n17')]
for t in cues+[q]:add(fx,t-.6,whoosh(1.2),.55,0,.5);add(fx,t,bell(74,3),.05,0,.6)
pr=[[50,57,62,65],[46,53,58,65],[43,50,58,62],[45,52,57,61]];mel=[77,76,74,81,79,77,74,70,74,77,76,73]
t=p+.3;i=0
while t<q-2.2:
    c=pr[(i//2)%4];add(mus,t,piano(c[0]-12 if i%2==0 else c[1]-12),.24,-.2,.5)
    for k in(1,2):
        for m_ in c[1:]:add(mus,t+k*.62,piano(m_,2),.07,-.1,.5)
    add(mus,t,box(mel[i%12]),.2,.25,.7)
    if i%3==1:add(mus,t+1.24,box(mel[(i+5)%12]-0),.12,.35,.7)
    t+=1.86;i+=1
add(mus,p,pad([50,57,65],q-p,800,2,1.5),.3,send=.3)
for k in range(5):t=cues[1]+.8+k*1.5+rg.random()*.5;add(fx,t,flt(thump(38,2,3),'low',300),.55,.5,.8)
add(mus,cues[2],choir([50,57,62,66,69],cues[3]-cues[2]+.8,1.5,1.5),.42,send=.8);add(fx,cues[1],wind(cues[2]-cues[1],600),.09);crackle(cues[2],q,.1)
# notebook
p,q=L('note');add(mus,p,pad([26,33,38,39],q-p+1,380,1.5,1.5),.9);w=C['w1']
for i in range(6):add(fx,p+1.5+i*.4,whisper(q-p-1.8-i*.4,i+40)*env(int((q-p-1.8-i*.4)*SR),(w[0]-p)*.7,.8),.06,[-.9,.9,-.4,.4,-.7,.7][i],.6)
add(fx,w[0]-2,riser(1.9),.22,0,.4);stab(w[0]-.08,.45);heart(w[0],q,54,60,.6);clock(p,w[0]-2)
# blood, walk
p,q=L('blood');add(fx,p,whoosh(.5),.5);add(fx,p+.15,creak(.5),.2);add(mus,p,pad([32,39,44,45],q-p+1,480,1,1.5),.7);x=C['n19'];stab(x[0]+(x[1]-x[0])*.62,.55);heart(x[0],q,66,84,.55);clock(p,q)
p,q=L('walk');add(mus,p,pad([31,38,43,46],q-p+1,450,1,1.5),.75);t=p+.4
while t<q-.7:add(fx,t,step(True),.5,-.3+(t-p)/(q-p)*.7,.4);(rg.random()<.45) and add(fx,t+.1,creak(.4),.1,0,.4);t+=.72
heart(p,q,72,80,.4);clock(p,q)
# mirror finale
p,q=L('face');end=C['n22'][1]+.5;add(mus,p,pad([38,41,45],C['n21'][0]-p+1,500,1,1),.6);add(mus,C['n21'][0]-.3,pad([26,33,39,44],end-C['n21'][0]+.3,700,3,.05),1.0);add(mus,C['n22'][0]-1,choir([62,63,68,69],end-C['n22'][0]+1,3,.05),.3,send=.4)
for i in range(5):d=end-C['n21'][0]-i*.3;add(fx,C['n21'][0]+i*.3,whisper(d,i+70)*np.linspace(0,1,int(d*SR))**1.5,.09,[-.9,.9,-.5,.5,0][i],.4)
heart(p,C['n22'][0],64,84,.55);heart(C['n22'][0],end,96,130,.8);stab(C['n22'][0]-.1,.7);add(fx,end-2.6,riser(2.6),.45);add(fx,end,thump(36,2.5,2),1.5,0,.8);add(fx,end+.05,ring(3.5,6400),.03,0,.3);add(fx,end+1.9,thump(46,.35,.2),.7);add(fx,end+2.15,thump(40,.35,.2),.45)
p,q=L('end');add(mus,p-.6,pad([38,45,50,53],q-p+.4,650,2,3),.6,send=.4);add(fx,p,wind(q-p,300),.06);add(fx,p+.4,bell(50),.25,0,.9)
for i,m in enumerate([74,77,81,80,77,74]):add(mus,p+1+i*.8,box(m),.18,(i%3-1)*.3,.8)
# reverb
def ir(d=2.8):t=T(d);return np.stack([flt(rg.standard_normal(len(t)),'band',[180,5200])*np.exp(-t*2.3) for _ in(0,1)],1)
I=ir();I/=np.sqrt((I**2).sum(0));rv=np.stack([fftconvolve(wet[:,k],I[:,k])[:N] for k in(0,1)],1)
bed=mus*.9+fx+rv*.55
small=ir(.35);small/=np.sqrt((small**2).sum(0));t=T(.35)
for lang in(sys.argv[1:] or['ru','uk']):
    vo=np.zeros((N,2));act=np.zeros(N)
    for s in TL['shots']:
        for c in s['cues']:
            f=f"{V}/{lang}/{c['id']}.wav"
            if not os.path.exists(f):continue
            r,x=wavfile.read(f);x=x.astype(float)/32768;x=resample_poly(x,SR,r);x=flt(x,'high',75);x*=.105/np.sqrt(np.mean(x[np.abs(x)>.01]**2));t0,t1=C[c['id']];i=int((t0+(t1-t0-len(x)/SR)*.3)*SR)
            y=np.stack([x,x],1);w=c['who'];k={'N':.10,'K':.24,'W':.9}[w];z=np.zeros((len(x)+int(1.6*SR),2));z[:len(x)]=y*(.75 if w=='W' else 1)
            rr=np.stack([fftconvolve(x,(I if w=='W' or s['id'] in('void','face') else small)[:,q]) for q in(0,1)],1)[:len(z)];z[:len(rr)]+=rr*k*(.55 if w!='W' else .5)
            if w=='W':
                for dl,g,p_ in((.045,.4,0),(.09,.35,1),(.31,.3,0),(.55,.22,1)):n=int(dl*SR);z[n:n+len(x),p_]+=x*g
            j=min(N,i+len(z));vo[i:j]+=z[:j-i];act[i:min(N,i+len(x))]=1
    g=1-.52*np.clip(flt(act,'low',2.2,1),0,1);mix=flt(bed,'high',34)*g[:,None]*.62+vo*1.25
    mix=np.tanh(mix*1.25)/1.12;mix/=max(1,np.abs(mix).max()/.95);fo=int(1.5*SR);e=int(TL['total']*SR);mix[e-fo:e]*=np.linspace(1,0,fo)[:,None];mix=mix[:e]
    wavfile.write(f'{OUT}/audio_{lang}.wav',SR,(mix*32767).astype(np.int16));print(lang,'peak',np.abs(mix).max().round(3),'voice s',act.sum()/SR)
