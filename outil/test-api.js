const h=require('../api/photo.js');const fs=require('fs');
(async()=>{const out=[];for(const q of ['code=59885','code=100979','code=3000123','code=210344','code=59885&nom=x','code=59832&json=2','code=59885&json=2','code=100979&json=2','code=913296&json=2','code=269427&json=2','code=653850&json=2','code=36597&json=2','code=245590&json=2','code=923639&json=2','code=33126&json=2','code=210344&json=2','ping=1']){
 const t=Date.now();let st,hd={},body='';const res={status(s){st=s;return this},setHeader(k,v){hd[k]=v},send(b){body=b;return this},json(o){body=JSON.stringify(o);return this},end(){return this}};
 await h({url:'/api/photo?'+q},res);out.push(`${q} -> ${st} ${hd.Location||body} (${Date.now()-t} ms)`);}
 fs.writeFileSync('outil/test-api.txt',out.join('\n'));console.log(out.join('\n'));})();
