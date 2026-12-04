from pathlib import Path
import json,base64,mimetypes
p=Path(__file__).resolve().parents[1]
assets={}
for f in (p/'dist').rglob('*'):
 if f.is_file() and 'server' not in f.relative_to(p/'dist').parts and '.openai' not in f.parts:
  assets['/'+str(f.relative_to(p/'dist'))]=[mimetypes.guess_type(f.name)[0] or 'application/octet-stream',base64.b64encode(f.read_bytes()).decode()]
documents={lang:json.loads((p/f'dist/data-{lang}.json').read_text()) for lang in ('es','ca')}
core=(p/'server/chat.mjs').read_text().replace('export async function chat','async function chat')
code=core+'\nconst documents='+json.dumps(documents,ensure_ascii=False)+';\nconst assets='+json.dumps(assets)+';\n'+'''export default {async fetch(request,env){const path=new URL(request.url).pathname;if(path==='/api/chat')return chat(request,env,documents);if(!['GET','HEAD'].includes(request.method))return new Response('Method not allowed',{status:405});const asset=assets[path==='/'?'/index.html':path];if(!asset)return new Response('Not found',{status:404});const bytes=Uint8Array.from(atob(asset[1]),c=>c.charCodeAt(0));return new Response(request.method==='HEAD'?null:bytes,{headers:{'Content-Type':asset[0],'X-Content-Type-Options':'nosniff'}})}};'''
(p/'dist/server').mkdir(exist_ok=True);(p/'dist/server/index.js').write_text(code)
