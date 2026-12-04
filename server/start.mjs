import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {chat} from './chat.mjs';
const root=fileURLToPath(new URL('../dist/',import.meta.url));
const documents=Object.fromEntries(await Promise.all(['es','ca'].map(async l=>[l,JSON.parse(await readFile(path.join(root,'data-'+l+'.json'),'utf8'))])));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.ttf':'font/ttf'};
http.createServer(async(req,res)=>{try{
 const url=new URL(req.url,'http://'+req.headers.host);let response;
 if(url.pathname==='/api/chat'){
 let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>16000){res.writeHead(413);res.end();return}chunks.push(chunk)}
 // Do not trust arbitrary forwarding headers. Configure trusted proxy addressing separately.
 const headers={...req.headers,'cf-connecting-ip':req.socket.remoteAddress};
 response=await chat(new Request(url,{method:req.method,headers,...(!['GET','HEAD'].includes(req.method)?{body:Buffer.concat(chunks)}:{})}),process.env,documents);
 }else{const target=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));if(!target.startsWith(root)||target.includes('/server/')){res.writeHead(404);res.end();return}try{response=new Response(await readFile(target),{headers:{'Content-Type':types[path.extname(target)]||'application/octet-stream'}})}catch{response=new Response('Not found',{status:404})}}
 res.writeHead(response.status,Object.fromEntries(response.headers));if(response.body&&req.method!=='HEAD'){for await(const chunk of response.body){if(res.destroyed)break;res.write(chunk)}}res.end();
 }catch{if(!res.headersSent)res.writeHead(500);res.end()}}).listen(Number(process.env.PORT||3000),'127.0.0.1',()=>console.log('Memòria Colonial: http://127.0.0.1:'+(process.env.PORT||3000)));
