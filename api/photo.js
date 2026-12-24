// Relais photos : /api/photo?code=59885&nom=LIBELLE -> redirige vers la photo Auchan.fr du produit (même méthode que l'outil Windows)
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
  let r = await search(code, code, 3);
  if (!r.img && !r.err && r.n === 0 && nom) r = await search(nom, code, 4);
  if (r.img) {
    const img = r.img.replace(/width=\d+/, 'width=500').replace(/height=\d+/, 'height=500').replace('format=rw', 'format=jpg');
    res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=2592000');
    res.setHeader('Location', img); return res.status(302).end();
  }
  res.setHeader('Cache-Control', r.err ? 'no-store' : 'public, max-age=3600, s-maxage=86400');
  return res.status(r.err ? 502 : 404).send(r.err ? 'Auchan.fr ne répond pas' : 'pas de photo');
};
