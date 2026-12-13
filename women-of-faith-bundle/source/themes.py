WHEAT='''<svg viewBox="0 0 60 120" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="{c}" stroke-width="2.2" stroke-linecap="round"><path d="M30 118 C30 90 31 60 30 14"/>{g}<path d="M30 14 L30 4"/></svg>'''
_g=''
for i,y in enumerate(range(22,92,12)):
    _g+=f'<ellipse cx="22" cy="{y}" rx="5" ry="9.5" transform="rotate(-28 22 {y})" fill="{{f}}"/><ellipse cx="38" cy="{y+5}" rx="5" ry="9.5" transform="rotate(28 38 {y+5})" fill="{{f}}"/>'
WHEAT=WHEAT.replace('{g}',_g)
SCEPTRE='''<svg viewBox="0 0 60 120" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="{c}" stroke-width="2.2" stroke-linecap="round"><line x1="30" y1="30" x2="30" y2="116"/><circle cx="30" cy="17" r="10" fill="{f}"/><path d="M22 30 Q30 36 38 30"/><circle cx="30" cy="5" r="2.6" fill="{c}"/><path d="M25 60 L35 60 M26 86 L34 86"/><circle cx="30" cy="116" r="3" fill="{c}"/></svg>'''
COAT='''<svg viewBox="0 0 80 110" xmlns="http://www.w3.org/2000/svg" fill="{f}" stroke="{c}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"><path d="M33 6 Q40 11 47 6 L58 11 L75 48 L66 52 L55 30 L63 104 L17 104 L25 30 L14 52 L5 48 L22 11 Z"/><path d="M33 6 Q40 18 47 6" fill="none"/><path d="M40 16 L40 40" fill="none"/><path d="M21 96 L59 96" fill="none" stroke-dasharray="3 4"/></svg>'''
THEMES={
 'ruth':dict(accent='#a8823a',label='#86662f',rule='#e3d4b2',quote='#fbf6ea',dots='#d6c398',row='#ede3cb',pg='#9a8660',motif=WHEAT,mfill='#f1e4c2'),
 'esther':dict(accent='#2f4a7a',label='#2f4a7a',rule='#c9d3e4',quote='#f1f4fa',dots='#b9c6dc',row='#dde4ef',pg='#6b7a95',motif=SCEPTRE,mfill='#e8c96a'),
 'hannah':dict(accent='#6e7f5e',label='#5d6c4f',rule='#d6ddcc',quote='#f5f6f0',dots='#c3ccb7',row='#e4e9dc',pg='#7d8870',motif=COAT,mfill='#eef0e6'),
}
def svg(key,size_px=None):
    t=THEMES[key]; s=t['motif'].replace('{c}',t['accent']).replace('{f}',t['mfill'])
    return s
def css(base,key):
    t=THEMES[key]
    for old,new in [('#a8805a',t['accent']),('#8a6a4a',t['label']),('#d9c6ad',t['rule']),('#faf5ee',t['quote']),('#cdbba5',t['dots']),('#e6d8c6',t['row']),('#8a7a6a',t['pg'])]:
        base=base.replace(old,new)
    base+=f'''
.title-page{{border:3px double {t['accent']};padding:0.5in;}}
.motif-lg svg{{height:1.5in;width:auto;margin-bottom:6pt}}
.motif-sm{{display:block;text-align:center;margin:0 0 2pt}} .motif-sm svg{{height:0.42in;width:auto}}
.who{{background:{t['quote']};border-left:3px solid {t['accent']};padding:9pt 12pt;margin:12pt 0 14pt;font-size:11.5pt}}
.who b{{font-family:'Inter',sans-serif;font-size:8.5pt;letter-spacing:.18em;text-transform:uppercase;color:{t['label']};display:block;margin-bottom:3pt;font-weight:600}}
.cards .grid{{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(4,2.05in);border-top:1px dashed #999;border-left:1px dashed #999}}
.cards .card{{border-right:1px dashed #999;border-bottom:1px dashed #999;display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center;padding:12pt 16pt}}
.cards .card svg{{height:0.38in;width:auto;margin-bottom:5pt}}
.cards .card p{{margin:0;font-style:italic;font-size:11pt;line-height:1.38}}
.cards .card cite{{margin-top:5pt}}
.cards .tip{{text-align:center;font-size:9.5pt;color:#6a5e52;margin:0 0 8pt}}
'''
    return base
