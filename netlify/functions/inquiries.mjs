import {getDatabase} from '@netlify/database';
import {inPreview} from '../../site/server/handler.mjs';
import {origin} from '../../site/server/google.mjs';
import {Problem} from '../../site/server/appointments.mjs';
import {formInquiry,fileInquiry} from '../../site/server/inquiries.mjs';

export const config={rateLimit:{windowLimit:6,windowSize:180,aggregateBy:['ip','domain']}};

// Write-only mirror. Netlify Forms handles the original request and notification.
export default async function collect(req,ctx){
  const end=status=>new Response(null,{status,headers:{'Cache-Control':'private, no-store'}});
  if(!inPreview(new URL(req.url),ctx))return end(404);
  if(req.method!=='POST'||req.headers.get('origin')!==origin||
    req.headers.get('content-type')!=='application/json')return end(403);
  if(Number(req.headers.get('content-length'))>24000)return end(413);
  try{
    const raw=await req.text();
    if(raw.length>12000)return end(413);
    const message=formInquiry(JSON.parse(raw));
    await fileInquiry(getDatabase().pool,message);
    return end(204);
  }catch(e){
    return end(e instanceof Problem || e instanceof SyntaxError?400:503);
  }
}
