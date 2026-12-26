"""script.json + voice lengths -> timeline.json (one timeline shared by both dubs: each cue lasts as long as its longer version)."""
import json,os,wave
here=os.path.dirname(os.path.abspath(__file__));V=os.environ.get('VOICE',here+'/voice')
def dur(i,l,t):
    f=f'{V}/{l}/{i}.wav'
    if os.path.exists(f):
        w=wave.open(f);return w.getnframes()/w.getframerate()
    return len(t)/14.5+.35
t=0;out=[]
for s in json.load(open(here+'/src/script.json')):
    a=t;t+=s['lead'];cs=[]
    for c in s['cues']:
        d=max(dur(c['id'],l,c[l]) for l in('ru','uk'));cs.append({**c,'t0':round(t-a,3),'t1':round(t-a+d,3)});t+=d+c['gap']
    t+=s['tail'];t=round(t*24)/24;out.append({'id':s['id'],'start':a,'end':t,'cues':cs})
json.dump({'fps':24,'total':t,'shots':out},open(here+'/src/timeline.json','w'),ensure_ascii=False,indent=0);print('total',t,[(s['id'],round(s['end']-s['start'],1)) for s in out])
