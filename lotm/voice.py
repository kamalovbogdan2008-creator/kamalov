"""Piper TTS -> voice/<lang>/<cue>.wav.  N narrator, K the hero's thoughts, W the whispering notebook."""
import json,os,sys,wave,numpy as np
from piper import PiperVoice,SynthesisConfig
H=os.path.dirname(os.path.abspath(__file__));M=os.environ['MODELS'];V=os.environ.get('VOICE',H+'/voice')
SAY={'ru':{},'uk':{}}
import re
# '+' precedes the stressed vowel; the Ukrainian model reads it as a combining acute
ST={w.replace('+',''):re.sub(r'\+(.)','\\1\u0301',w) for w in '''бол+яче с+ильно бол+ить голов+а г+олову чж+оу мінж+уй відч+ув б+іль н+іби г+острий предм+ет прон+изував йог+о скр+оню м+оже прок+инувся ув+і с+ні зв+ідки так+ий рапт+овий помр+у з+автра йт+и роб+оту б+іса невдов+олення нач+альника прокид+айся встав+ай нар+ешті в+ін в+ипростався с+ів п+еред оч+има відкр+илася зав+іса багр+яного к+ольору дерев\'+яний ст+іл розг+орнута запис+на кн+ижка кн+ижку д+ивні с+имволи нап+исані густ+им чорн+илом зг+асла наст+інна л+ампа чорн+ильниця розм+итим силу+етом +ангела п+оруч пер+ом лат+унний револьв+ер пістол+ет несвід+омо підн+яв посер+ед н+еба безтурб+отно світ+ив п+овний м+ісяць шв+идко вст+ав н+оги сл+ухалися схвильов+ано огляд+ав кімн+ату дв+оє кор+ичневих двер+ей невел+ике дерев\'+яне л+іжко ш+афа розч+иненими дверц+ятами д+ивний пр+истрій шест+ернями в+угільна п+іч кастр+улями вел+ике тр+існуте дз+еркало т+емне вол+осся к+арі +очі ллян+а сор+очка старов+инна кімн+ата крив+авий пересел+ився заспок+ойся р+аптом св+ідомості промайн+ули ур+ивки сп+огадів кл+ейн мор+етті корол+івство ло+ен м+істо т+інген випускн+ик істор+ичного факульт+ету університ+ету х+ой б+атько серж+ант корол+івської +армії заг+инув колоні+альному конфл+ікті півд+енному контин+енті м+ати в+ірна послід+овниця бог+ині в+ічної н+очі пом+ерла кол+и вступ+ив залиш+илися т+ільки ст+арший бр+ат мол+одша сестр+а пер+евів п+огляд незнай+омий т+екст поступ+ово зрозум+ілим ус+і помр+уть вкл+ючно мн+ою м+іг дозв+олити соб+і кра+ю ст+олу темн+ів черв+оний відб+иток рук+и це бул+а кр+ов розб+ив кр+ок кр+оком наближ+ався потр+існаного дз+еркала +отже з+араз бл+иском м+ісячного св+ітла поверн+ув відб+ило потв+орну р+ану її кра+ї бул+и обп+алені'''.split()}
vo={'ru':{'N':('ru_RU-ruslan-medium',None,1.08),'K':('ru_RU-denis-medium',None,1.0),'W':('ru_RU-ruslan-medium',None,1.35)},
    'uk':{'N':('uk_UA-ukrainian_tts-medium',1,1.05),'K':('uk_UA-ukrainian_tts-medium',1,.94),'W':('uk_UA-ukrainian_tts-medium',1,1.3)}}
ld={}
for l in('ru','uk'):
    os.makedirs(f'{V}/{l}',exist_ok=True)
    for s in json.load(open(H+'/src/script.json')):
        for c in s['cues']:
            m,sp,ls=vo[l][c['who']];ld.setdefault(m,None);ld[m]=ld[m] or PiperVoice.load(f'{M}/{m}.onnx')
            t=c[l].lower() if l=='uk' else c[l]
            for a,b in SAY[l].items():t=t.replace(a,b)
            if l=='uk':t=re.sub(r"[а-яіїєґ']+",lambda m:ST.get(m[0],m[0]),t)
            x=[];sr=22050
            for k in ld[m].synthesize(t,SynthesisConfig(speaker_id=sp,length_scale=ls,noise_scale=.6,noise_w_scale=.75)):sr=k.sample_rate;x+=[k.audio_float_array,np.zeros(int(sr*(.32 if c['who']!='K' else .22)))]
            x=np.concatenate(x);e=np.where(np.abs(x)>.012)[0];x=x[max(0,e[0]-600):e[-1]+1800]
            if l=='uk' and c['who']=='K': # one male Ukrainian voice: thoughts pitched up a little so they differ from the narrator
                n=int(len(x)/1.075);x=np.interp(np.linspace(0,len(x)-1,n),np.arange(len(x)),x)
            if c['who']=='W':n=int(len(x)*1.12);x=np.interp(np.linspace(0,len(x)-1,n),np.arange(len(x)),x)
            w=wave.open(f"{V}/{l}/{c['id']}.wav",'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes((np.clip(x/np.abs(x).max()*.9,-1,1)*32767).astype('<i2').tobytes());w.close()
