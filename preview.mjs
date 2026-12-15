import http from 'node:http';
import {readFile} from 'node:fs/promises';
const base=new URL('./',import.meta.url);
const server=http.createServer(async(req,res)=>{
  const path=new URL(req.url,'http://localhost').pathname;
  let file,type;
  if(path==='/'||path==='/preview.html'){file=new URL('preview.html',base);type='text/html; charset=utf-8'}
  else if(/^\/profile\/cards\/[a-z0-9-]+\.svg$/.test(path)){file=new URL(path.slice(1),base);type='image/svg+xml'}
  else if(path==='/profile.zip'&&process.env.PROFILE_ARCHIVE){file=process.env.PROFILE_ARCHIVE;type='application/zip';res.setHeader('Content-Disposition','attachment; filename="Chaitanya-profile.zip"')}
  if(file){try{const data=await readFile(file);res.writeHead(200,{'Content-Type':type});res.end(data);return}catch{}}
  res.writeHead(404);res.end('File unavailable');
});
server.listen(Number(process.env.PORT||3000),process.env.PROFILE_HOST||'127.0.0.1',()=>console.log('Preview on port '+server.address().port));
