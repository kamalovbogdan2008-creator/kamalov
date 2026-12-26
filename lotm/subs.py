"""timeline.json -> subs_<lang>.ass (subtitles, title card, the notebook line, end card)."""
import json,os
H=os.path.dirname(os.path.abspath(__file__));O=os.environ.get('OUT',H);TL=json.load(open(H+'/src/timeline.json'))
S={s['id']:s for s in TL['shots']}
def ts(t):t=max(0,t);return f'{int(t//3600)}:{int(t//60%60):02d}:{t%60:05.2f}'
X={'uk':('ВОЛОДАР ТАЙН','Розділ перший','Усі помруть,','включно зі мною.','Кінець першого розділу'),'ru':('ПОВЕЛИТЕЛЬ ТАЙН','Глава первая','Все умрут,','включая меня.','Конец первой главы')}
for l,(ti,ch,a,b,en) in X.items():
    o=['[Script Info]\nScriptType: v4.00+\nPlayResX: 1920\nPlayResY: 1080\nWrapStyle: 0\nScaledBorderAndShadow: yes\n\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding',
     'Style: N,PT Serif,54,&H00EAF2F8,0,&H30060308,&H80000000,0,0,0,0,100,100,0.5,0,1,4,2,2,220,220,58,1','Style: K,PT Serif,56,&H00B4DCFF,0,&H30060308,&H80000000,0,1,0,0,100,100,0.5,0,1,4,2,2,220,220,58,1',
     'Style: T,Old Standard TT,132,&H00D8E8F6,0,&H50100618,&H80000000,0,0,0,0,100,100,14,0,1,2,4,5,0,0,0,1','Style: C,Old Standard TT,60,&H00D0E4F8,0,&H50100618,&H80000000,0,0,0,0,100,100,6,0,1,2,3,5,0,0,0,1','Style: H,Marck Script,104,&H00100C2E,0,&H00000000,&H00000000,0,0,0,0,100,100,1,0,1,0,0,5,0,0,0,1','\n[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text']
    ev=lambda x,y,st,t:o.append(f'Dialogue: 0,{ts(x)},{ts(y)},{st},,0,0,0,,{t}')
    ev(6.2,12.6,'T',r'{\pos(960,560)\fad(1400,900)\blur1.2\t(0,6400,\fsp22)}'+ti);ev(7.6,12.6,'C',r'{\pos(960,672)\fad(1200,900)\blur.6}'+ch)
    for s in TL['shots']:
        for i,c in enumerate(s['cues']):
            if c['who']=='W':continue
            nx=s['cues'][i+1]['t0'] if i+1<len(s['cues']) else s['end']-s['start'];ev(s['start']+c['t0']-.08,s['start']+min(c['t1']+.35,nx-.1),c['who'],r'{\fad(140,160)\blur.6}'+c[l].replace('...','…'))
    n=S['note'];w=[c for c in n['cues'] if c['id']=='w1'][0];t0=n['start']+w['t0']-.9;t1=n['end'];d=int((t1-t0)*1000)
    for k,(t,y) in enumerate(((a,400),(b,540))):ev(t0+k*.25,t1,'H',rf'{{\pos(960,{y})\fad(900,0)\blur.8\frz1.2\t(0,{d},\fscx108\fscy108)}}'+t)
    e=S['end'];ev(e['start']+1.6,e['end']-1,'T',r'{\pos(960,860)\fs84\fad(1200,900)\blur1}'+en)
    open(f'{O}/subs_{l}.ass','w').write('\n'.join(o)+'\n')
