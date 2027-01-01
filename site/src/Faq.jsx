import React, { useEffect, useRef, useState } from 'react';
import { ShopPhoto } from './ShopGallery.jsx';
import { topics, questions, searchFaq } from './faq.mjs';
import './faq.css';

const paths={
  booking:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-12 5 3 3 5-5',
  tuning:'M3 18a10 10 0 1 1 18 0H3Zm9-4 5-5M5 13h1m1-5 .8.8M12 6v1m6 6h1',
  prep:'M8 5H5v16h14V5h-3M9 3h6v4H9zM8 12l2 2 5-5m-7 8h8',
  deposits:'M2 5h20v14H2zM2 10h20M6 15h4',
  shops:'M3 21V8l9-5 9 5v13H3Zm4 0V11h10v10M7 14h10M7 17h10',
  fuel:'M3 21h12M5 21V4h8v17M5 10h8m0 3h2q2 0 2 2v2q0 2 2 2t2-2V9l-4-4m4 6h-2V8',
  search:'M16 9.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15 15l6 6',
  arrow:'M3 12h17m-6-6 6 6-6 6',
  right:'m9 6 6 6-6 6',
  close:'m6 6 12 12M18 6 6 18'
};
function Icon({name}){
  return <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
}

function selection(){
  const id=location.hash.slice(1);
  const question=questions.find(q=>q.id===id);
  const topic=topics.find(t=>t.id===(question?.topic||id))||topics[0];
  return {topic,open:question?.id||topic.items[0].id};
}

export default function Faq(){
  const [view,setView]=useState(selection);
  const [query,setQuery]=useState('');
  const search=useRef(null);
  const filtering=!!query.trim();
  const items=filtering?searchFaq(query):view.topic.items;
  useEffect(()=>{
    const restore=()=>{setQuery('');setView(selection())};
    window.addEventListener('hashchange',restore);
    return ()=>window.removeEventListener('hashchange',restore);
  },[]);
  function choose(topic){
    setQuery('');
    setView({topic,open:topic.items[0].id});
    history.replaceState(null,'','#'+topic.id);
  }
  function filter(value){
    setQuery(value);
    setView({...view,open:value.trim()?'':view.topic.items[0].id});
    if(location.hash)history.replaceState(null,'',location.pathname);
  }
  function toggle(item){
    const open=view.open===item.id?'':item.id;
    setView({...view,open});
    history.replaceState(null,'',open?'#'+open:filtering?location.pathname:'#'+view.topic.id);
  }
  function clear(){
    filter('');
    search.current.focus();
  }
  return <div className="faq">
    <header className="fq-hero">
      <div className="shell">
        <div className="fq-image" aria-hidden="true"><ShopPhoto id="itb-stacks" first /></div>
        <div className="fq-intro">
          <p className="work-label">EFItrix / Customer guide</p>
          <h1>Shop <em>FAQ</em></h1>
          <div role="search" className="fq-search">
            <Icon name="search"/>
            <input ref={search} value={query} type="search" aria-label="Search all questions" placeholder="Search “deposit” or “E85”" onChange={e=>filter(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')clear()}}/>
            {query&&<button onClick={clear} aria-label="Clear search field"><Icon name="close"/></button>}
          </div>
        </div>
      </div>
    </header>
    <div className="shell fq-layout">
      <div className="fq-menu">
        <h2 id="fq-topics">Browse topics</h2>
        <div className="fq-desktop" role="group" aria-labelledby="fq-topics">
          {topics.map(t=><button key={t.id} aria-pressed={!filtering&&t===view.topic} onClick={()=>choose(t)}>
            <Icon name={t.id}/>{t.name}<Icon name="right"/>
          </button>)}
        </div>
        <select className="fq-mobile" aria-labelledby="fq-topics" value={filtering?'':view.topic.id} onChange={e=>choose(topics.find(t=>t.id===e.target.value))}>
          {filtering&&<option disabled value="">Searching all topics</option>}
          {topics.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>
      <section className="fq-questions" aria-labelledby="fq-title">
        <header>
          <h2 id="fq-title">{filtering?'Search results':view.topic.name}</h2>
          <span role="status">{items.length} {filtering?'result':'question'}{items.length!==1?'s':''}</span>
        </header>
        {items.map(item=>{
          const expanded=item.id===view.open;
          return <article className="fq-item" key={item.id} id={item.id}>
            <h3><button aria-expanded={expanded} aria-controls={'answer-'+item.id} onClick={()=>toggle(item)}>
              {item.question}<span aria-hidden="true"/>
            </button></h3>
            <div hidden={!expanded} id={'answer-'+item.id}>
              <p>{item.answer}</p>
              <a href={item.href}>{item.label}<Icon name="arrow"/></a>
            </div>
          </article>;
        })}
        {!items.length&&<div className="fq-none">
          <p>Try a shorter search like “deposit” or “dyno”, or <a href="/contact">ask the shop</a> about your setup.</p>
          <button onClick={clear}>Clear search</button>
        </div>}
      </section>
    </div>
    <section className="fq-help"><div className="shell">
      <div><h2>Still have a question?</h2><p>Tell us what you drive, what’s changed and where you’re getting stuck.</p></div>
      <a className="button primary" href="/contact">Contact EFItrix <span aria-hidden="true">→</span></a>
    </div></section>
  </div>;
}
