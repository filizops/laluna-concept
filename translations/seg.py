import re,html,json,glob,os
INL={'a','em','strong','b','i','br','small','sup','abbr'}
TOK=re.compile(r'(<!--.*?-->|<script\b.*?</script>|<style\b.*?</style>|<svg\b.*?</svg>|<[^>]+>)',re.S)
ATTR=re.compile(r'\b(alt|aria-label|title|placeholder|content|data-[a-z-]+)="([^"]*)"')
has=lambda s:re.search(r'[A-Za-z]{2}',html.unescape(s)) is not None
def tagname(t):
    m=re.match(r'</?([a-zA-Z0-9]+)',t);return m[1].lower() if m else ''
def runs(src):
    """yield ('raw',text) or ('seg',key,tags,lead,trail)"""
    toks=TOK.split(src);out=[];cur=[];no=[]
    def flush():
        nonlocal cur
        if not cur:return
        # trim leading/trailing: unbalanced tags & whitespace
        a,b=0,len(cur)
        def split(L):
            # no bare text outside any inline tag -> emit pieces separately
            depth=0;bare=False
            for t in L:
                if t.startswith('<'):
                    n=tagname(t)
                    if n=='br' or t.endswith('/>'):continue
                    depth+= -1 if t.startswith('</') else 1
                elif depth==0 and has(t):bare=True
            return bare,depth
        while a<b and (cur[a].startswith('<') or not cur[a].strip()) and not (cur[a].startswith('<') and not cur[a].startswith('</') and tagname(cur[a])!='br'):out.append(('raw',cur[a]));a+=1
        L=cur[a:b];tail=[]
        while L and not L[-1].strip():tail.insert(0,L.pop())
        while L and tagname(L[-1])=='br' and L[-1].startswith('<'):tail.insert(0,L.pop())
        bare,depth=split(L)
        if L and has(''.join(x for x in L if not x.startswith('<'))):
            if bare and depth==0:
                tags=[];stack=[];key=''
                for t in L:
                    if t.startswith('<'):
                        n=tagname(t)
                        if n=='br':key+='<br>'
                        elif t.startswith('</'):key+=f'</{stack.pop()}>'
                        else:tags.append(t);stack.append(len(tags));key+=f'<{len(tags)}>'
                    else:key+=re.sub(r'\s+',' ',html.unescape(t))
                m=re.match(r'^(\s*)(.*?)(\s*)$',key,re.S);out.append(('seg',m[2],tags,m[1],m[3]))
            else:
                for t in L:
                    if t.startswith('<') or not has(t):out.append(('raw',t))
                    else:
                        k=re.sub(r'\s+',' ',html.unescape(t));m=re.match(r'^(\s*)(.*?)(\s*)$',k,re.S);out.append(('seg',m[2],[],m[1],m[3]))
        else:out.extend(('raw',t) for t in L)
        out.extend(('raw',t) for t in tail);cur=[]
    skip=0
    for t in toks:
        if not t:continue
        n=tagname(t) if t.startswith('<') else ''
        if skip or (t.startswith('<') and 'translate="no"' in t):
            flush();out.append(('raw',t))
            if n not in('br','img','input','link','meta') and not t.startswith('<!') and not t.endswith('/>') and not re.match(r'<(svg|script|style)',t):
                if t.startswith('</'):skip-=1
                elif t.startswith('<'):skip+=1
            continue
        if t.startswith('<') and (n not in INL or t.startswith('<!')):flush();out.append(('raw',t))
        elif n and n!='br' and t.startswith('</') and sum((-1 if x.startswith('</') else 1) for x in cur if x.startswith('<') and tagname(x)!='br')<=0:flush();out.append(('raw',t))
        else:cur.append(t)
    flush();return out
def attrs(t):
    r=[]
    for m in ATTR.finditer(t):
        k,v=m[1],m[2]
        if k=='content' and 'name="description"' not in t and 'property="og:' not in t:continue
        if k.startswith('data-') and k not in('data-eyebrow','data-label','data-title','data-text','data-caption','data-unit','data-hint','data-subject','data-keep'):continue
        if has(v):r.append((k,html.unescape(v)))
    return r
SKIPP={'map-3d.html','map-classic.html','tour.html','404.html'}
def pages(r):return sorted(f for f in os.listdir(r) if f.endswith('.html') and f not in SKIPP)
