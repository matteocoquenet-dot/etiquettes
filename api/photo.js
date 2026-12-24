// Relais photos : /api/photo?code=59885&nom=LIBELLE -> redirige vers la photo Auchan.fr du produit (même méthode que l'outil Windows)
// Avec &json=2 -> {"nom":"Hepar Eau minérale plate naturelle 6x75cl","photo":"https://…"} (null si introuvable)
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const SITE = 'https://www.auchan.fr';
const dec = s => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
// la fiche du produit, une seule demande : auchan.fr renvoie /x/pr-<CUG> vers la bonne fiche.
// Si Auchan.fr refuse (403, 429…), on n'insiste pas : la page réessaie plus tard.
async function fiche(code) {
  try {
    const r = await fetch(SITE + '/x/pr-' + code, { headers: { 'User-Agent': UA, 'Accept-Language': 'fr-FR,fr;q=0.9', 'Accept': 'text/html,*/*' }, signal: AbortSignal.timeout(12000) });
    if (r.status === 404 || r.status === 410) return {};
    if (!r.ok) return { err: r.status };
    const h = await r.text();
    if (!refOk(h, code)) return {};
    const m = /<meta[^>]*property="og:image"[^>]*content="([^"]+)"/i.exec(h), photo = m && dec(m[1]);
    return { nom: titre(h), photo: photo && photo.startsWith('https://cdn.auchan.fr/media/') ? photo : null, bio: BIO(titreEntier(h)) };
  } catch (e) { return { err: 1 }; }
}
/* ---- nom du produit (seulement avec &json=2) ---- */
const ent = s => dec(s.replace(/<[^>]+>/g, ' ')).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&eacute;/g, 'é').replace(/&egrave;/g, 'è').replace(/&agrave;/g, 'à').replace(/\s+/g, ' ').trim();
const BIO = s => /(^|[^\p{L}\d])(bio|biologiques?)(?![\p{L}\d])/iu.test(s || '');
// renvoie un nom propre, ou null si ce n'est pas un nom de produit (page de recherche, titre du site, code seul…)
function propre(s) {
  if (!s) return null;
  const t = ent(s).replace(/^a saisir\s*!\s*/i, '').replace(/\s*[-–|]\s*Auchan(\.fr)?\s*$/i, '').replace(/\s+(pas cher|à prix auchan)\s*$/i, '').trim();
  if (t.length < 3 || t.length > 140 || !/\p{L}{3}/u.test(t) || /recherche|r[ée]sultat|auchan\.fr|^auchan$|^(image|photo|logo|accueil|produit)$/i.test(t)) return null;
  return t.replace(/[A-ZÀ-ÖØ-Þ]{3,}/g, w => w[0] + w.slice(1).toLowerCase()).replace(/(\d)l\b/g, '$1L');
}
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
  while (w.length > 2 && (w.join(' ').length > max || (w.cut && (PETITS.test(w[w.length - 1]) || /^\d+$/.test(w[w.length - 1]))))) { w.pop(); w.cut = 1; }
  return w.join(' ').replace(/[,;:]$/, '') + (format ? ' ' + format : '');
}
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const u = new URL(req.url, 'http://x');
  if (u.searchParams.has('ping')) { res.setHeader('Cache-Control', 'no-store'); return res.status(200).send('ok'); }
  const code = (u.searchParams.get('code') || '').trim();
  if (!/^\d{3,9}$/.test(code)) return res.status(400).send('code invalide');
  const taille = x => x.replace(/width=\d+/, 'width=500').replace(/height=\d+/, 'height=500').replace('format=rw', 'format=jpg');
  const p = await fiche(code);
  if (p.photo) p.photo = taille(p.photo);
  res.setHeader('Cache-Control', p.err ? 'no-store' : p.photo ? 'public, max-age=86400, s-maxage=2592000' : 'public, max-age=3600, s-maxage=86400');
  if (p.err) res.setHeader('X-Auchan', String(p.err));
  if (u.searchParams.has('json')) return res.status(p.err ? 502 : 200).json({ nom: p.nom || null, photo: p.photo || null, bio: !!p.bio });
  if (p.photo) { res.setHeader('Location', p.photo); return res.status(302).end(); }
  return res.status(p.err ? 502 : 404).send(p.err ? 'Auchan.fr ne répond pas' : 'pas de photo');
};
