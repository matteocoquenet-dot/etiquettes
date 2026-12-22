import urllib.request,urllib.parse,re,json,time
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
def get(u,h=None):
    r=urllib.request.Request(u,headers={'User-Agent':UA,'Accept-Language':'fr-FR,fr;q=0.9','Accept':'text/html,*/*',**(h or {})})
    try:
        with urllib.request.urlopen(r,timeout=25) as x: return x.status,x.read().decode('utf-8','replace'),dict(x.headers)
    except Exception as e: return getattr(e,'code',0),str(e)[:200],{}
out=[];A='https://www.auchan.fr/recherche?text='
for c in ['59885','100979']:
    for name,u in [('direct',A+c),('allorigins','https://api.allorigins.win/raw?url='+urllib.parse.quote(A+c)),('codetabs','https://api.codetabs.com/v1/proxy?quest='+urllib.parse.quote(A+c)),('corsproxy','https://corsproxy.io/?url='+urllib.parse.quote(A+c))]:
        t=time.time();st,b,h=get(u,{'Origin':'https://matteocoquenet-dot.github.io'})
        prim=re.findall(r'https://cdn\.auchan\.fr/media/[^"\'\s<>]*PRIMARY[^"\'\s<>]*',b)
        ref=bool(re.search(r'R[^\s\d]{1,8}f[^0-9]{0,80}?\b'+c+r'\b',re.sub('<[^>]+>',' ',b)))
        out.append(dict(code=c,via=name,status=st,len=len(b),secs=round(time.time()-t,1),ref=ref,primary=prim[:1],links=re.findall(r'href="(/[^"#?]+/pr-C\d+)',b)[:3],acao=h.get('Access-Control-Allow-Origin') or h.get('access-control-allow-origin'),debut=b[:150]))
json.dump(out,open('outil/sonde.json','w'),indent=1,ensure_ascii=False)
