export const endpoint='/.netlify/functions/shop';
export async function unpack(res){
  if(res.status===204)return {};
  const data=await res.json().catch(()=>({error:'The preview service is unavailable.'}));
  if(!res.ok || !data || (data.error && !data.rows))throw Object.assign(new Error(data.error||'Refresh the preview and try again.'),{status:res.status});
  return data;
}
export const access=()=>fetch(endpoint+'?action=status',{cache:'no-store'}).then(unpack);
export const shopCall=(action,params={})=>fetch(endpoint,{method:'POST',cache:'no-store',
  headers:{'Content-Type':'application/json'},body:JSON.stringify({...params,action})}).then(unpack);
