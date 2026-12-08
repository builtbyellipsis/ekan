const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../apps/website/deployment'));
const config = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8'));
const types = { '.html':'text/html; charset=utf-8', '.js':'application/javascript', '.css':'text/css', '.json':'application/json', '.svg':'image/svg+xml', '.ttf':'font/ttf', '.glb':'model/gltf-binary', '.mp4':'video/mp4', '.jpg':'image/jpeg', '.png':'image/png' };
http.createServer((req,res)=>{
 let pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 const rewrite = config.rewrites.find(r=>r.source===pathname);
 if(rewrite) pathname=rewrite.destination;
 if(pathname==='/') pathname='/index.html';
 const file=path.resolve(root, '.'+pathname);
 if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
 fs.stat(file,(error,stat)=>{
  if(error||!stat.isFile()){res.writeHead(404);return res.end('Not found')}
  const headers={'Content-Type':types[path.extname(file)]||'application/octet-stream','Accept-Ranges':'bytes'};
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'');
  if(range){const start=Number(range[1]),end=Math.min(range[2]?Number(range[2]):stat.size-1,stat.size-1);if(start>end){res.writeHead(416,{'Content-Range':`bytes */${stat.size}`});return res.end()};res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${stat.size}`,'Content-Length':end-start+1});if(req.method==='HEAD')res.end();else fs.createReadStream(file,{start,end}).pipe(res)}
  else{res.writeHead(200,{...headers,'Content-Length':stat.size});if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res)}
 })
}).listen(Number(process.env.PORT || 5177), '127.0.0.1', function () {
 console.log('Snapshot: http://127.0.0.1:' + this.address().port + '/');
});
