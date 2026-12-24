// Vérifie le relais : le code du dépôt (depuis GitHub), puis le relais en ligne (Vercel) avec la réponse exacte d'Auchan.fr
const fs=require('fs');const H=require('../api/photo.js');const o=[];const w=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{for(const c of ['160757','59885','36597']){await new Promise(ok=>{const res={setHeader(){},status(s){this.s=s;return this},send(b){o.push('dépôt '+c+' '+this.s+' '+b);ok()},json(b){o.push('dépôt '+c+' '+this.s+' '+JSON.stringify(b));ok()},end(){ok()}};H({url:'/api/photo?json=2&code='+c},res)});await w(1500)}
await w(75000);for(const c of ['160757','59885','36597','160757']){const t=Date.now();const r=await fetch('https://etiquettes-nine.vercel.app/api/photo?code='+c+'&json=2&t='+t);o.push(new Date().toISOString()+' en ligne '+c+' '+r.status+' réponse Auchan.fr='+(r.headers.get('x-auchan')||'ok')+' '+(await r.text()).slice(0,160)+' '+(Date.now()-t)+'ms');await w(5000)}
fs.writeFileSync('outil/test-api.txt',o.join('\n')+'\n')})();
