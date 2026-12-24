"""The Journal: articles live in journal.json, pages are written to journal/ (English only).
Called by build.py: index() fills the list in journal.html, articles() writes one page per story."""
import json,re,html,os,shutil
H=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(H)+'/'
J=sorted(json.load(open(H+'/journal.json')),key=lambda a:a['date'],reverse=True)
MON='January February March April May June July August September October November December'.split()
TOPICS=[('trip','Plan your trip'),('hotel','News from Laluna'),('love','Weddings and romance'),('art','Art, nature and community'),('events','Festivals and holidays'),('well','Food, spa and yoga')]
FRONT=['an-evening-for-the-ocean-oceanic-global-short-film-festival-at-laluna','laluna-turns-25','a-creative-journey']
PHOTO=dict(trip='how-can-i-get-to-grenada',hotel='happy-new-year-the-wrap-up',love='caribbean-june-wedding',art='grenada-sculpture-garden',events='caribbean-festival')   # photo of each topic
NONOTE={'chef-albert','the-albert-paul-laluna-chef-forever-scholarship'}   # stories without that note
RECENT='2026-09'   # older stories carry a note: prices and times may have changed
e=lambda s:html.escape(s)
when=lambda a:MON[int(a['date'][5:7])-1]+' '+a['date'][:4]
def pic(p,alt,sizes,up='',eager=False,cls=''):
    f=lambda w:f'{up}assets/img/journal/{p["img"]}-{w}.webp'
    return f'<img alt="{e(alt)}"{cls} {"fetchpriority=%shigh%s"%(chr(34),chr(34)) if eager else "loading=%slazy%s"%(chr(34),chr(34))} width="{p["w"]}" height="{p["h"]}" src="{f(p["sizes"][-1])}" srcset="{", ".join(f(w)+f" {w}w" for w in p["sizes"])}" sizes="{sizes}"/>'
def card(a,base,up,h='h3'):
    return f'<a class="story" href="{base}{a["slug"]}.html">{pic(a["lead"],"","(max-width:760px) 92vw, 30vw",up)}<{h} translate="no">{e(a["title"])}</{h}><span>{when(a)}</span></a>'
def index():
    by={a['slug']:a for a in J};o='<div class="stories">'+''.join(card(by[s],'journal/','') for s in FRONT)+'</div>'
    for k,t in TOPICS:
        L=[a for a in J if a['topic']==k];p=by.get(PHOTO.get(k)) or next(a for a in L if a['lead']['w']>=900)
        o+=f'<section class="topic"><div><h3>{t}</h3>{pic(p["lead"],"","(max-width:860px) 92vw, 28vw")}</div><ul class="menu journal">'+''.join(f'<li><b translate="no"><a href="journal/{a["slug"]}.html">{e(a["title"])}</a></b><span class="price">{when(a)}</span></li>' for a in L)+'</ul></section>'
    s=open(R+'journal.html').read()
    s=re.sub(r'<!--stories-->.*?<!--/stories-->',lambda m:'<!--stories-->'+o+'<!--/stories-->',s,flags=re.S);open(R+'journal.html','w').write(s)
def body(a):
    o=''
    for i,b in enumerate(a['body']):
        if 'img' in b:
            c=a['body'][i+1].get('cap') if i+1<len(a['body']) else None
            cl=' class="tall"' if b['h']>b['w']*1.1 else (' class="small"' if b['w']<640 else '')
            o+=f'<figure{cl}>{pic(b,b["alt"] or a["title"],"(max-width:760px) 92vw, 720px","../")}'+(f'<figcaption>{c}</figcaption>' if c else '')+'</figure>\n'
        elif 'p' in b:o+=f'<p>{b["p"]}</p>\n'
        elif 'h' in b:o+=f'<h2>{e(b["h"])}</h2>\n'
        elif 'ul' in b or 'ol' in b:
            k='ul' if 'ul' in b else 'ol';o+=f'<{k}>'+''.join(f'<li>{x}</li>' for x in b[k])+f'</{k}>\n'
    return o
def up(s):
    "journal.html chrome, one folder down"
    return re.sub(r'((?:href|src)=")(?!https?:|mailto:|tel:|#|\.\./|data:)',r'\1../',s)
def articles(BASE):
    shutil.rmtree(R+'journal',ignore_errors=True);os.makedirs(R+'journal')
    s=open(R+'journal.html').read()
    s=re.sub(r'<!--share-->.*?<!--/share-->|<link href="[^"]*" hreflang="[a-z-]+" rel="alternate"/>','',s,flags=re.S)
    m=re.search(r'<main id="main">.*?(?=<section aria-labelledby="reserve-title")',s,re.S);top,end=up(s[:m.start()]),up(s[m.end():])
    top=top.replace('<body class="','<body class="story-page ',1)
    for n,a in enumerate(J):
        rel=[x for x in J if x['topic']==a['topic'] and x is not a];k=[x['slug'] for x in J if x['topic']==a['topic']].index(a['slug']);rel=(rel[k:]+rel[:k])[:3]
        u=f'{BASE}journal/{a["slug"]}.html';im=f'{BASE}assets/img/journal/{a["lead"]["img"]}-{a["lead"]["sizes"][-1]}.webp';T=a['title']
        d=lambda x:e(x)
        hd=''.join(f'<meta property="og:{p}" content="{d(v)}"/>' for p,v in(('type','article'),('site_name','Laluna Boutique Hotel & Villas'),('locale','en_GB'),('title',T),('description',a['desc']),('url',u),('image',im)))+f'<meta name="twitter:card" content="summary_large_image"/><meta property="article:published_time" content="{a["date"]}"/>'
        ld={"@context":"https://schema.org","@type":"BlogPosting","headline":T,"description":a['desc'],"image":im,"datePublished":a['date'],"mainEntityOfPage":u,"author":{"@type":"Organization","name":"Laluna Boutique Hotel & Villas"},"publisher":{"@type":"Organization","name":"Laluna Boutique Hotel & Villas"}}
        t=re.sub(r'<title>.*?</title>',lambda _:f'<title>{e(T)} | Laluna Journal</title>',top,count=1)
        t=re.sub(r'<meta content="[^"]*" name="description"/>',lambda _:f'<meta content="{d(a["desc"])}" name="description"/>',t,count=1)
        t=t.replace('</head>',f'<link href="{u}" rel="canonical"/>'+hd+'<script type="application/ld+json">'+json.dumps(ld,ensure_ascii=False).replace('</','<\\/')+'</script></head>',1)
        note='' if a['date'][:7]>=RECENT or a['slug'] in NONOTE else f'<p class="aged">This story is from {when(a)}. Prices, offers, flights and opening times may have changed: see our <a href="../specials.html">current offers</a> or <a href="../contact.html">ask us</a>.</p>'
        P=a['lead'];cl=' tall' if P['h']>P['w']*1.05 else (' small' if P['w']<900 else '')
        x=f'''<main id="main">
<article class="article" data-theme="light">
<header><a class="back" href="../journal.html">The Laluna journal</a><h1>{e(T)}</h1><p class="date"><time datetime="{a["date"]}">{when(a)}</time></p></header>
<figure class="lead{cl}">{pic(P,P["alt"] or T,"(max-width:1100px) 92vw, 1080px","../",True)}</figure>
<div class="text">{note}
{body(a)}</div>
</article>
<section aria-labelledby="more-t" class="section more-stories" data-theme="light"><div class="wrap"><h2 id="more-t">More from the journal</h2><div class="stories">{"".join(card(r,"","../") for r in rel)}</div></div></section>
'''
        open(f'{R}journal/{a["slug"]}.html','w').write(t+x+end)
    f=R+'launch/sitemap.xml';s=re.sub(r'<url><loc>https://laluna.com/journal/[^<]*</loc></url>\n','',open(f).read())
    open(f,'w').write(s.replace('</urlset>',''.join(f'<url><loc>https://laluna.com/journal/{a["slug"]}.html</loc></url>\n' for a in J)+'</urlset>'))
    print('journal:',len(J),'stories')
