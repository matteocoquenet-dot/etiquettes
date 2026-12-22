# Cherche les photos Auchan.fr des codes demandés (même méthode que l'outil Windows) et met à jour photos.json
import urllib.request,urllib.parse,re,json,time,os,sys,glob,html as H,random,datetime,csv,io
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
SITE='https://www.auchan.fr'
DB='photos.json'; LOG='outil/rapport.txt'
db=json.load(open(DB)) if os.path.exists(DB) else {}
log=[]
def page(u):
    for t in range(2):
        time.sleep(random.uniform(.4,.9))
        try:
            r=urllib.request.Request(u,headers={'User-Agent':UA,'Accept-Language':'fr-FR,fr;q=0.9','Accept':'text/html,*/*'})
            with urllib.request.urlopen(r,timeout=25) as x: return x.read().decode('utf-8','replace')
        except Exception as e:
            st=getattr(e,'code',0);log.append(f'    ERREUR {st} {u}')
            if st in(403,429): time.sleep(5)
            else: return None
    return None
def check(h,code):
    if not h: return None,None
    txt=H.unescape(re.sub(r'<[^>]+>',' ',h))
    if not re.search(r'R[^\s\d]{1,8}f[^0-9]{0,80}?\b'+re.escape(code)+r'\b',txt,re.I): return None,None
    m=re.search(r'<h1[^>]*>(.*?)</h1>',h,re.S|re.I); nom=re.sub(r'\s+',' ',H.unescape(re.sub('<[^>]+>',' ',m.group(1)))).strip() if m else ''
    c=[H.unescape(x) for x in re.findall(r'(https://cdn\.auchan\.fr/media/[^"\'\s<>]+)',h)]
    img=next((x for x in c if re.search(r'^https://cdn\.auchan\.fr/media/[^/]*PRIMARY',x,re.I)),None)
    if nom.lower().startswith('votre recherche'): nom=''
    return img,nom[:120]
def search(q,code,mx):
    h=page(SITE+'/recherche?text='+urllib.parse.quote(q)); img,nom=check(h,code)
    if img: return img,nom,0
    if not h: return None,'',-1
    links=list(dict.fromkeys(re.findall(r'href="(/[^"#?]+/pr-C\d+)',h)))[:mx]
    for l in links:
        img,nom=check(page(SITE+l),code)
        if img: return img,nom,len(links)
    return None,'',len(links)
FORCE=set()
def codes():
    out={}
    for f in sorted(glob.glob('demandes/*')):
        t=open(f,encoding='utf-8-sig',errors='replace').read()
        rows=list(csv.reader(io.StringIO(t),delimiter=';' if t.split('\n')[0].count(';')>t.split('\n')[0].count(',') else ','))
        if rows and any(h.strip().lower()=='article' for h in rows[0]):
            hd=[h.strip().lower() for h in rows[0]];a=hd.index('article');d=hd.index('description') if 'description' in hd else None
            for r in rows[1:]:
                if len(r)>a and r[a].strip(): out[r[a].strip()]=re.sub(r'\s+',' ',H.unescape(r[d])).strip() if d is not None and len(r)>d else ''
        else:
            for c in re.findall(r'\b\d{3,9}\b',t): out.setdefault(c,'')
    for l in os.environ.get('CODES','').splitlines():          # demande : « code ; libellé » ou codes en vrac
        m=re.match(r'\s*(\d{3,9})\s*;\s*(.+)$',l)
        if m: out[m.group(1)]=m.group(2).strip(); FORCE.add(m.group(1)); continue
        for c in re.findall(r'\b\d{3,9}\b',l): out.setdefault(c,''); FORCE.add(c)
    return out
todo=codes(); now=datetime.date.today().isoformat(); n=0;ok=0
for code,lib in todo.items():
    e=db.get(code)
    if code in FORCE and e and e.get('absent'): e=None
    if e and (e.get('url') or (e.get('absent') and (datetime.date.today()-datetime.date.fromisoformat(e['absent'])).days<7)): continue
    n+=1; log.append(f'== {code} {lib}')
    img,nom,nl=search(code,code,3)
    if not img and nl==0 and lib: img,nom,nl=search(lib,code,4)
    if img:
        img=re.sub(r'width=\d+','width=500',re.sub(r'height=\d+','height=500',img)).replace('format=rw','format=jpg')
        try:
            r=urllib.request.Request(img,headers={'User-Agent':UA})
            with urllib.request.urlopen(r,timeout=30) as x: data=x.read()
        except Exception as ex: data=b''; log.append(f'   image illisible : {ex}')
        if len(data)>3000:
            os.makedirs('photos',exist_ok=True); open(f'photos/{code}.jpg','wb').write(data)
            db[code]={'url':f'photos/{code}.jpg','nom':nom,'date':now}; ok+=1; log.append('   OK '+img)
        else: log.append('   image trop petite')
    elif nl!=-1: db[code]={'absent':now}; log.append('   pas trouvée')
    if n%25==0: json.dump(db,open(DB,'w'),ensure_ascii=False,indent=0,sort_keys=True)
json.dump(db,open(DB,'w'),ensure_ascii=False,indent=0,sort_keys=True)
open(LOG,'w').write(f'{datetime.datetime.now():%d/%m/%Y %H:%M} : {n} cherchées, {ok} trouvées, base = {sum(1 for v in db.values() if v.get("url"))} photos\n\n'+'\n'.join(log))
print(open(LOG).read()[:3000])
