import urllib.request,re,gzip,json
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
def get(u):
    try:
        r=urllib.request.Request(u,headers={'User-Agent':UA,'Accept-Language':'fr-FR'})
        with urllib.request.urlopen(r,timeout=30) as x:
            b=x.read()
            if b[:2]==b'\x1f\x8b': b=gzip.decompress(b)
            return x.status,b.decode('utf-8','replace')
    except Exception as e: return getattr(e,'code',0),str(e)
out={}
st,rb=get('https://www.auchan.fr/robots.txt');out['robots']=rb[:3000]
maps=re.findall(r'(?im)^sitemap:\s*(\S+)',rb) or ['https://www.auchan.fr/sitemap.xml']
out['maps']={}
for m in maps[:5]:
    st,b=get(m);locs=re.findall(r'<loc>([^<]+)</loc>',b);out['maps'][m]=[st,len(locs),locs[:40]]
    for sub in [l for l in locs if 'prod' in l.lower()][:3]:
        s2,b2=get(sub);l2=re.findall(r'<loc>([^<]+)</loc>',b2);out['maps'][sub]=[s2,len(l2),l2[:5]]
# une fiche produit : la Réf est-elle le code article ?
st,h=get('https://www.auchan.fr/recherche?text=59885')
t=re.sub('<[^>]+>',' ',h);i=t.find('Réf');out['fiche_ref']=re.sub(r'\s+',' ',t[max(0,i-60):i+200])
out['canon']=re.findall(r'<link rel="canonical" href="([^"]+)"',h)[:2]
# lien direct vers l'image (hotlink depuis une page github.io)
try:
    r=urllib.request.Request('https://cdn.auchan.fr/media/A0219910121000059885PRIMARY_0x0/B2CD/?width=300&height=300&fit=pad&format=jpg',headers={'User-Agent':UA,'Referer':'https://matteocoquenet-dot.github.io/etiquettes/'})
    with urllib.request.urlopen(r,timeout=20) as x: out['hotlink']=[x.status,len(x.read()),x.headers.get('Content-Type')]
except Exception as e: out['hotlink']=str(e)
json.dump(out,open('outil/sonde-catalogue.json','w'),indent=1,ensure_ascii=False)
