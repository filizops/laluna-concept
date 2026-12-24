"""Rebuilds it/ es/ fr/ from the English pages and texts.json. Run: python3 translations/build.py
A text that is not in texts.json stays in English and is listed at the end."""
import sys,shutil
sys.path.insert(0,__file__.rsplit('/',1)[0])
from seg import *
H=os.path.dirname(os.path.abspath(__file__));R=os.path.dirname(H)+'/'
BASE='https://filizops.github.io/%s/'%R.rstrip('/').rsplit('/',1)[1]   # change to https://laluna.com/ at launch
LOC={'en':'en_GB','it':'it_IT','es':'es_ES','fr':'fr_FR'}
T=json.load(open(H+'/texts.json'));NAMES={'en':'English','it':'Italiano','es':'Español','fr':'Français'}
miss=set()
import journal;journal.index()
def fmt(v,l):
    v=re.sub(r'(?<=\d),(?=\d{3}\b)',{'it':'.','es':'.','fr':'\u202f'}[l],v)
    v=v.replace('EC$2.7169','EC$2,7169')
    if l=='fr':v=re.sub(r' (?=[:;?!»%])','\u00a0',v).replace('« ','«\u00a0')
    return v
def tr(k,l):
    if k in T[l]:return fmt(T[l][k],l)
    n=re.sub(r'\s+',' ',k).strip()
    if n in T[l]:return fmt(T[l][n],l)
    if re.search('[A-Za-z]{3}',re.sub(r'\S+@\S+|@\w+|WhatsApp','',k)):miss.add(k)
    return k
esc=lambda s:html.escape(s,quote=False)
def seg(x,l):
    _,k,tags,a,b=x;v=re.split(r'(<br>|</?\d+>)',tr(k,l));o=''
    for p in v:
        m=re.fullmatch(r'<(/?)(\d+)>',p)
        o+= '<br/>' if p=='<br>' else (f'</{tagname(tags[int(m[2])-1])}>' if m[1] else url(tag(tags[int(m[2])-1],l))) if m else esc(p)
    return a+o+b
def tag(t,l):
    ok=dict.fromkeys(f'{k}={v}' for k,v in attrs(t))
    return ATTR.sub(lambda m:f'{m[1]}="{html.escape(tr(html.unescape(m[2]),l))}"' if f'{m[1]}={html.unescape(m[2])}' in ok else m[0],t)
def url(t):
    return re.sub(r'(?<=[\s"\',])(assets|journal)/',r'../\1/',t) if '="' in t else t
def switch(l,f):
    p=lambda x:f if x==l else ('' if l=='en' else '../')+('' if x=='en' else x+'/')+f
    A=lambda n:''.join(f'<a {"aria-current=%strue%s "%(chr(34),chr(34)) if x==l else ""}data-lang="{x}" href="{p(x)}" hreflang="{x}" lang="{x}">{n(x)}</a>' for x in NAMES)
    alt=''.join(f'<link href="{p(x)}" hreflang="{x}" rel="alternate"/>' for x in NAMES)
    return A(str.upper),A(NAMES.get),alt
def share(s,l,f):
    "link preview (WhatsApp, Facebook, X) and, on the home page, the hotel's data for Google"
    a=lambda x:html.escape(html.unescape(x))
    ti=re.search(r'<title>(.*?)</title>',s)[1];d=re.search(r'<meta content="([^"]*)" name="description"',s)[1]
    u=BASE+('' if l=='en' else l+'/')+('' if f=='index.html' else f);im=f'{BASE}assets/img/og/{f[:-5]}.jpg'
    o=''.join(f'<meta property="og:{k}" content="{a(v)}"/>' for k,v in(('type','website'),('site_name','Laluna Boutique Hotel & Villas'),('locale',LOC[l]),('title',ti),('description',d),('url',u),('image',im),('image:width','1200'),('image:height','630')))+'<meta name="twitter:card" content="summary_large_image"/>'
    if f=='index.html':
        o+='<script type="application/ld+json">'+json.dumps({"@context":"https://schema.org","@type":"Hotel","name":"Laluna Boutique Hotel & Villas","description":html.unescape(d),"url":u,"image":im,"telephone":"+1 473 439 0001","email":"info@laluna.com","checkinTime":"15:00","checkoutTime":"11:00","address":{"@type":"PostalAddress","streetAddress":"Morne Rouge, P.O. Box 1500","addressLocality":"St. George's","addressCountry":"GD"},"amenityFeature":[{"@type":"LocationFeatureSpecification","name":n,"value":True} for n in("Private plunge pools","Spa","Yoga pavilion","Restaurant","Bar","Gym","Water sports","Free wifi")]},ensure_ascii=False)+'</script>'
    return s.replace('</head>','<!--share-->'+o+'<!--/share--></head>',1)
def langs(s,l,f):
    mini,full,alt=switch(l,f)
    s=re.sub(r'(<div [^>]*class="lang-mini"[^>]*>).*?</div>',lambda m:m[1]+mini+'</div>',s,flags=re.S)
    s=re.sub(r'(<div [^>]*class="lang"[^>]*>).*?</div>',lambda m:m[1]+full+'</div>',s,flags=re.S)
    s=re.sub(r'<link href="[^"]*" hreflang="[a-z-]+" rel="alternate"/>','',s)
    return s.replace('</head>',alt+'</head>',1)
for f in pages(R):
    en=langs(re.sub(r'<!--share-->.*?<!--/share-->','',open(R+f).read(),flags=re.S),'en',f);open(R+f,'w').write(share(en,'en',f))
    for l in('it','es','fr'):
        o=''
        for x in runs(en):
            if x[0]=='seg':o+=seg(x,l);continue
            t=x[1]
            if 'id="air-places"' in t[:60]:
                a,b=t.split('>',1);D=json.loads(b[:-9])
                for z in D:
                    for k in('title','text','cta'):z[k]=tr(z[k],l)
                t=a+'>'+json.dumps(D,ensure_ascii=False)+'</script>'
            elif t.startswith('<') and not re.match(r'<(style|svg|!)',t):t=url(tag(t,l))
            o+=t
        o=o.replace('<html lang="en"',f'<html lang="{l}"',1)
        if l=='fr' and f=='map.html':o=o.replace('>Coucher du soleil</button>','>Couchant</button>')
        os.makedirs(R+l,exist_ok=True);open(f'{R}{l}/{f}','w').write(share(langs(o,l,f),l,f))
journal.articles(BASE)
print('left in English:',len(miss));[print(' -',m) for m in sorted(miss)]
