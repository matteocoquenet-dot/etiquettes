import urllib.request,re,gzip,json,collections
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
def get(u):
    try:
        r=urllib.request.Request(u,headers={'User-Agent':UA,'Accept-Language':'fr-FR'})
        with urllib.request.urlopen(r,timeout=40) as x:
            b=x.read()
            if b[:2]==b'\x1f\x8b': b=gzip.decompress(b)
            return x.status,b.decode('utf-8','replace')
    except Exception as e: return getattr(e,'code',0),str(e)
out={'maps':{}};allu=[]
st,b=get('https://www.auchan.fr/sitemaps/sitemap-products.xml')
for m in re.findall(r'<loc>([^<]+)</loc>',b):
    s2,b2=get(m);l=re.findall(r'<loc>([^<]+)</loc>',b2);allu+=l;out['maps'][m]=[s2,len(l)]
out['total']=len(allu)
cat=collections.Counter(u.split('/')[3] if u.count('/')>4 else '?' for u in allu);out['racines']=cat.most_common(40)
out['exemples']=allu[:5]+allu[-5:]
samp=[]
for u in allu[:3]+[x for x in allu if 'eau' in x][:2]:
    s,h=get(u);t=re.sub(r'\s+',' ',re.sub('<[^>]+>',' ',h));i=t.find('Réf')
    samp.append([u,s,t[i-20:i+80] if i>=0 else 'pas de Réf',re.findall(r'https://cdn\.auchan\.fr/media/[^"\'\s<>]*PRIMARY[^"\'\s<>]*',h)[:1]])
out['fiches']=samp
json.dump(out,open('outil/sonde-catalogue.json','w'),indent=1,ensure_ascii=False)
