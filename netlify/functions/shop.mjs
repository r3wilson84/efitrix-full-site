import { getDatabase } from '@netlify/database';
import { handler } from '../../site/server/handler.mjs';

export default async function shop(request,context){
  return handler(request,context,()=>getDatabase().pool,process.env.EFITRIX_GOOGLE_WEB,{
    key:process.env.EFITRIX_STRIPE_TEST_KEY,webhook:process.env.EFITRIX_STRIPE_TEST_WEBHOOK
  });
}
