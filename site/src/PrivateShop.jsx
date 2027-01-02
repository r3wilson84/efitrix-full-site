import React,{useEffect,useState} from 'react';
import {access,shopCall,endpoint} from './shop-api.mjs';
import './admin.css';

const Dashboard=React.lazy(()=>import('./Admin.jsx'));
export default function PrivateShop(){
  const [state,setState]=useState(null),[error,setError]=useState('');
  async function load(){
    setError('');
    try{
      const status=await access();
      if(status.authenticated)setState(await shopCall('read'));
      else setState(status);
    }catch{setState({});setError('Couldn’t reach the shop service. Check the connection and try again.')}
  }
  useEffect(()=>{
    const params=new URLSearchParams(location.search);
    if(params.has('code')||params.has('state')||params.has('access')){
      history.replaceState(null,'','/admin'+(params.get('signin')==='retry'?'?signin=retry':'')+location.hash);
    }
    load();
    const restore=e=>{if(e.persisted)location.reload()};
    window.addEventListener('pageshow',restore);
    return ()=>window.removeEventListener('pageshow',restore);
  },[]);
  if(state?.rows)return <Dashboard initial={state}/>;
  const retry=location.search.includes('signin=retry');
  return <main className="sd sd-signin"><section>
    <img src="/assets/efitrix-logo.png" alt="EFItrix"/>
    <div className="sd-panel">
      <small>SHOP ACCESS &nbsp; / &nbsp; PREVIEW #1</small>
      <h1>Shop dashboard</h1>
      <p>Sign in with the authorized Google account to review appointments, build sheets and customer records.</p>
      {retry&&<p role="alert">Access wasn’t granted. Check the Google account and permissions, then try again.</p>}
      {state?.ready&&state.configured?<a className="sd-primary" href={endpoint+'?action=login&visit='+encodeURIComponent(location.hash.slice(1))}>Sign in with Google <span>→</span></a>:
        <p role="status">{!state?'Checking access…':error||(!state.ready?'Shop storage is unavailable. Access is locked.':'Google sign-in setup is pending. Access is locked.')}</p>}
      {state&&(!state.ready||!state.configured)&&<button onClick={load}>Check again</button>}
    </div>
    <a href="/">← Back to EFItrix</a>
    <a href="/privacy#providers">Google access &amp; privacy →</a>
  </section></main>;
}
