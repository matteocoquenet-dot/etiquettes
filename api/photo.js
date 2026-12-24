// Relais photos : /api/photo?code=59885&nom=LIBELLE -> redirige vers la photo Auchan.fr du produit (même méthode que l'outil Windows)
// Avec &json=2 -> {"nom":"Hepar Eau minérale plate naturelle 6x75cl","photo":"https://…"} (null si introuvable)
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const SITE = 'https://www.auchan.fr';
const dec = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
async function page(u) {
  for (let t = 0; t < 2; t++) {
    try {
      const r = await fetch(u, { headers: { 'User-Agent': UA, 'Accept-Language': 'fr-FR,fr;q=0.9', 'Accept': 'text/html,*/*' }, signal: AbortSignal.timeout(12000) });
      if (r.ok) return await r.text();
      if (r.status !== 403 && r.status !== 429) return null;
    } catch (e) { if (t) return null; }
    await new Promise(r => setTimeout(r, 1500));
  }
  return null;
}
function check(h, code) {
  if (!h) return null;
  const txt = dec(h.replace(/<[^>]+>/g, ' '));
  if (!new RegExp('R[^\\s\\d]{1,8}f[^0-9]{0,80}?\\b' + code + '\\b', 'i').test(txt)) return null;
  const c = [...h.matchAll(/(https:\/\/cdn\.auchan\.fr\/media\/[^"'\s<>]+)/g)].map(m => dec(m[1]));
  return c.find(x => /^https:\/\/cdn\.auchan\.fr\/media\/[^/]*PRIMARY/i.test(x)) || null;
}
/* ---- nom du produit (seulement avec &json=2) ---- */
const ent = s => dec(s.replace(/<[^>]+>/g, ' ')).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&eacute;/g, 'é').replace(/&egrave;/g, 'è').replace(/&agrave;/g, 'à').replace(/\s+/g, ' ').trim();
const BIO = s => /(^|[^\p{L}\d])(bio|biologiques?)(?![\p{L}\d])/iu.test(s || '');
// renvoie un nom propre, ou null si ce n'est pas un nom de produit (page de recherche, titre du site, code seul…)
function propre(s) {
  if (!s) return null;
  const t = ent(s).replace(/\s*[-–|]\s*Auchan(\.fr)?\s*$/i, '').replace(/\s+(pas cher|à prix auchan)\s*$/i, '').trim();
  if (t.length < 3 || t.length > 140 || !/\p{L}{3}/u.test(t) || /recherche|r[ée]sultat|auchan\.fr|^auchan$|^(image|photo|logo|accueil|produit)$/i.test(t)) return null;
  return t.replace(/[A-ZÀ-ÖØ-Þ]{3,}/g, w => w[0] + w.slice(1).toLowerCase()).replace(/(\d)l\b/g, '$1L');
}
const attr = (tag, a) => { const m = new RegExp('\\s' + a + '\\s*=\\s*("([^"]*)"|\'([^\']*)\')', 'i').exec(tag); return m ? m[2] || m[3] : null; };
const titreEntier = h => { const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(h || ''); return propre(m && m[1]); };
function titre(h) { const m = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(h || ''); return court(propre(m && m[1])); }
// « Réf / EAN : 100979 / 844… » : la référence de la fiche doit être exactement le CUG
function refOk(h, code) { return !!h && new RegExp('R[ée]f[^0-9]{0,60}\\b0*' + code + '\\b', 'i').test(ent(h.replace(/<script[\s\S]*?<\/script>/gi, ' '))); }
// nom lisible sur l'étiquette : on retire les derniers mots s'il est trop long, sans jamais couper le format
const PETITS = /^(de|du|des|d'|la|le|les|l'|aux?|à|en|et|avec|sans|pour|sur|par|ou|au|x|\+|-|&)$/i;
function court(nom, format) {
  if (!nom) return null;
  if (!format) { const m = /\s((?:\d+\s?x\s?)?[\d.,]+\s?(?:k?g|mg|[cm]?l))$/i.exec(nom); if (m) { format = m[1]; nom = nom.slice(0, m.index); } }
  const w = nom.split(' '), max = 54 - (format ? format.length + 1 : 0);
  while (w.length > 2 && (w.join(' ').length > max || (w.cut && PETITS.test(w[w.length - 1])))) { w.pop(); w.cut = 1; }
  return w.join(' ').replace(/[,;:]$/, '') + (format ? ' ' + format : '');
}
// les produits de la page de recherche : fiche, photo, marque + nom + format
function produits(h) {
  return [...h.matchAll(/<article\b[\s\S]*?<\/article>/gi)].map(m => {
    const a = m[0], g = (re) => (re.exec(a) || [])[1];
    const lien = g(/href="(?:https:\/\/www\.auchan\.fr)?(\/[^"#?]+\/pr-[^"#?]+)"/i), photo = dec(g(/itemprop="image"\s+content="([^"]+)"/i) || g(/(https:\/\/cdn\.auchan\.fr\/media\/[^"'\s<>]*PRIMARY[^"'\s<>]*)/i) || '');
    const formats = [...a.matchAll(/class="product-attribute"[^>]*?(?:aria-label="([^"]*)")?[^>]*>([\s\S]*?)<\/span>/gi)].map(x => [ent(x[1] || ''), ent(x[2])]);
    const f = (formats.find(x => /contenance/i.test(x[0])) || formats[0] || [])[1];
    const texte = propre(g(/itemprop="name[^"]*"[^>]*>([\s\S]*?)<\/p>/i)) || propre(g(/<img\b[^>]*\salt="([^"]{8,})"/i));
    return { lien, photo, bio: BIO(texte), nom: court(texte, f && texte && !texte.toLowerCase().includes(f.toLowerCase()) ? f.replace(/(\d)l\b/g, '$1L') : '') };
  }).filter(p => p.lien || p.photo);
}
// le produit dont la référence est bien le CUG
async function produit(q, code) {
  const h = await page(SITE + '/recherche?text=' + encodeURIComponent(q));
  if (!h) return { err: 1 };
  const l = produits(h).slice(0, 4);
  if (!l.length) return refOk(h, code) ? { nom: titre(h), photo: check(h, code), bio: BIO(titreEntier(h)) } : {};
  const f = await Promise.all(l.map(p => p.lien ? page(SITE + p.lien) : null));
  let i = f.findIndex(x => refOk(x, code));
  if (i < 0) i = l.findIndex(p => new RegExp('\\D?0{2,}' + code + 'PRIMARY').test(p.photo)); // le CUG est souvent écrit dans le nom de la photo
  return i < 0 ? {} : { nom: l[i].nom || titre(f[i]), photo: l[i].photo || null, bio: l[i].bio || BIO(titreEntier(f[i])) };
}
async function search(q, code, max) {
  const h = await page(SITE + '/recherche?text=' + encodeURIComponent(q));
  let img = check(h, code); if (img) return { img };
  if (!h) return { err: 1 };
  const links = [...new Set([...h.matchAll(/href="(\/[^"#?]+\/pr-C\d+)/g)].map(m => m[1]))].slice(0, max);
  for (const l of links) { img = check(await page(SITE + l), code); if (img) return { img }; }
  return { n: links.length };
}
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const u = new URL(req.url, 'http://x');
  if (u.searchParams.has('ping')) { res.setHeader('Cache-Control', 'no-store'); return res.status(200).send('ok'); }
  const code = (u.searchParams.get('code') || '').trim(), nom = (u.searchParams.get('nom') || '').trim().slice(0, 80);
  if (!/^\d{3,9}$/.test(code)) return res.status(400).send('code invalide');
  const taille = x => x.replace(/width=\d+/, 'width=500').replace(/height=\d+/, 'height=500').replace('format=rw', 'format=jpg');
  if (u.searchParams.has('json')) {
    let p = await produit(code, code);
    if (!p.err && !p.nom && !p.photo && nom) p = await produit(nom, code);
    res.setHeader('Cache-Control', p.nom && p.photo ? 'public, max-age=86400, s-maxage=2592000' : 'no-store');
    return res.status(p.err ? 502 : 200).json({ nom: p.nom || null, photo: p.photo ? taille(p.photo) : null, bio: !!p.bio });
  }
  let r = await search(code, code, 3);
  if (!r.img && !r.err && r.n === 0 && nom) r = await search(nom, code, 4);
  if (r.img) {
    const img = taille(r.img);
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=2592000');
    res.setHeader('Location', img); return res.status(302).end();
  }
  res.setHeader('Cache-Control', r.err ? 'no-store' : 'public, max-age=3600, s-maxage=86400');
  return res.status(r.err ? 502 : 404).send(r.err ? 'Auchan.fr ne répond pas' : 'pas de photo');
};
