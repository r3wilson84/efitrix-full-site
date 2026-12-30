import { getDatabase } from '@netlify/database';
import { handler } from '../../site/server/handler.mjs';

export default async function shop(request,context){
  return handler(request,context,()=>getDatabase().pool,process.env.EFITRIX_GOOGLE_WEB);
}
