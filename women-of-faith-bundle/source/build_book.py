import sys, html, importlib, themes
sys.path.insert(0,'/tmp/claude-0/s/450223597543/scratchpad')
mod, css_file, out, JL = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
TK=mod.replace('_data','')
M=themes.svg(TK)
D = importlib.import_module(mod); m = D.meta; E = html.escape
lines = lambda k: '<div class="lines">' + '<div class="ln"></div>'*k + '</div>'
P=[]
P.append(f'<section class="title-page"><div class="motif-lg">{M}</div><p class="kicker">{m["kicker"]}</p><h1 style="white-space:nowrap;{"font-size:46pt" if len(m["title"])>12 else ""}">{E(m["title"])}</h1><p class="sub">{E(m["sub"])}</p><div class="rule"></div><p class="kv">“{m["tag"][0]}”</p><p class="kvref">{m["tag"][1]}</p></section>')
P.append('<section class="copy-page"><p>Scripture quotations are from the King James Version of the Holy Bible.</p><p>Every fact in this devotional is taken directly from Scripture, with chapter and verse given so you can read it for yourself.</p><p>© She Prospers Designs. For personal use only.</p></section>')
toc=''.join(f'<li><span class="tday">Day {d["n"]}</span><span class="ttl">{E(d["title"])}</span><span class="tref">{E(d["ref"])}</span></li>' for d in D.days)
P.append(f'<section class="toc"><h2 class="ph">Contents</h2><ol>{toc}<li><span class="tday"></span><span class="ttl">{E(m["people_title"])}</span><span class="tref"></span></li></ol></section>')
P.append(f'''<section class="intro"><h2 class="ph">How to Use This Book</h2><p>{E(m["scope"])} Every fact comes straight from Scripture, with the verse cited so you can check it yourself.</p><div class="who"><b>Who this study is for</b>{E(m["who"])}</div><p>Each day has the same parts:</p>
<ol class="steps"><li><b>Read</b> the passage in your own Bible first.</li><li><b>Key verse</b> — one verse to carry with you.</li><li><b>What the Bible says</b> — the facts of the passage, each with its reference.</li><li><b>Reflect and pray</b> — a short application drawn only from the text, and a prayer.</li><li><b>Journal</b> — two questions, with room to write your answers.</li></ol><p>At the back you will find cut-out verse cards: eight of the key verses, ready to trim by hand or with a cutting machine.</p><p class="center orn2">❦</p></section>''')
for d in D.days:
    also=f' <span class="also">· also {E(d["also"])}</span>' if d["also"] else ''
    facts=''.join(f'<li>{E(f)}</li>' for f in d["facts"])
    P.append(f'<section class="day"><span class="motif-sm">{M}</span><p class="daynum">Day {d["n"]}</p><h2>{E(d["title"])}</h2><p class="read">Read: {E(d["ref"])}{also}</p><blockquote><p>“{E(d["key"][0])}”</p><cite>{E(d["key"][1])}</cite></blockquote><h3>What the Bible Says</h3><ul class="facts">{facts}</ul></section>')
    q=''.join(f'<p class="q"><span>{i+1}.</span> {E(x)}</p>{lines(JL)}' for i,x in enumerate(d["journal"]))
    P.append(f'<section class="day journal"><p class="daynum">Day {d["n"]} · {E(d["title"])}</p><h3>Reflect</h3><p>{E(d["reflect"])}</p><h3>Pray</h3><p class="prayer">{E(d["prayer"])}</p><h3>Journal</h3>{q}</section>')
keys=sorted([d["key"] for d in D.days],key=lambda k:len(k[0]))[:8]
keys=[k for d in D.days for k in [d["key"]] if k in keys]
cards=''.join(f'<div class="card">{M}<p>“{E(k[0])}”</p><cite>{E(k[1])}</cite></div>' for k in keys)
P.append(f'<section class="cards"><p class="daynum">Verse Cards</p><p class="tip">Cut along the dashed lines. Tuck one in your Bible, on the mirror or in a card for a friend.</p><div class="grid">{cards}</div></section>')
rows=''.join(f'<tr><td class="pn">{E(a)}</td><td>{E(b)}</td><td class="vr">{E(c)}</td></tr>' for a,b,c in D.people)
P.append(f'<section class="people"><h2 class="ph">{E(m["people_title"])}</h2><table><thead><tr><th>Person</th><th>Who they are, from Scripture</th><th>{E(m["people_col"])}</th></tr></thead><tbody>{rows}</tbody></table><p class="center orn2">❦</p><p class="center mem">“{E(m["mem"][0])}”<br><span>{E(m["mem"][1])}</span></p></section>')
P.append(f'<section class="journal notes"><p class="daynum">Notes</p>{lines(20)}</section>')
css=themes.css(open('/tmp/claude-0/s/450223597543/scratchpad/'+css_file).read(),TK)
open(out,'w').write(f'<!DOCTYPE html><html><head><meta charset="utf-8"><title>{E(m["title"])}: {E(m["sub"])}</title><style>{css}</style></head><body>{"".join(P)}</body></html>')
