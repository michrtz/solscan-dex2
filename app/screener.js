"use client";
import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";

const SOLANA_TOKENS = [
  "So11111111111111111111111111111111111111112",
  "DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263",
  "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
  "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R",
  "orcaEKTdK7LKz57vaAYr9QeNsVEPfiu6QeMU1kektZE",
  "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3",
  "jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL",
  "TNSRxcUxoT9xBG3de7PiJyTDYu7kskLqcpddxnEJAS6",
  "85VBFQZC9TZkfaptBWjvUw7YbZjy52A6mjtPGjstQAmQ",
  "EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm",
  "7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr",
  "rndrizKT3MK1iimdxRdWabcF7Zg7AR5T4nud4EkHBof",
  "hntyVP6YFm1Hg25TN9WGLqM12b8TQmcknKrdu1oxWux",
  "DRIFT9GFe31BQAQ7rqZ42Fv4hT5EBms62viMKLqiXBe6",
  "KMNo3nJsBXfcpJTVhZcXLW7RmTwTt4GVFE7suUBo9sS",
];
const SEARCH_Q = ["BONK SOL","WIF SOL","POPCAT SOL","BOME SOL","SLERF SOL","SAMO SOL"];

// ── Formatters ───────────────────────────────────────────────────────────────
const fmt=(n)=>{if(n==null||isNaN(n))return"—";if(n>=1e9)return`$${(n/1e9).toFixed(2)}B`;if(n>=1e6)return`$${(n/1e6).toFixed(2)}M`;if(n>=1e3)return`$${(n/1e3).toFixed(2)}K`;return`$${n.toFixed(2)}`};
const fmtP=(n)=>{if(n==null||isNaN(n))return"—";if(n<0.00001)return`$${n.toExponential(2)}`;if(n<0.01)return`$${n.toFixed(8)}`;if(n<1)return`$${n.toFixed(6)}`;if(n<100)return`$${n.toFixed(4)}`;return`$${n.toFixed(2)}`};
const fmtPct=(n)=>{if(n==null||isNaN(n))return"—";return`${n>=0?"+":""}${n.toFixed(2)}%`};
const fmtN=(n)=>{if(n==null||isNaN(n))return"—";if(n>=1e6)return`${(n/1e6).toFixed(1)}M`;if(n>=1e3)return`${(n/1e3).toFixed(1)}K`;return n.toString()};

// ── Parse DexScreener pair ───────────────────────────────────────────────────
function parsePair(p){
  const vm5=p.volume?.m5||0,v1h=p.volume?.h1||0,v6h=p.volume?.h6||0,v24h=p.volume?.h24||0;
  const v2h=v1h+(v6h-v1h)*(1/5), v4h=v1h+(v6h-v1h)*(3/5), v12h=v6h+(v24h-v6h)*(6/18);
  const br=v24h/24;
  const vg=(vol,hrs)=>br>0?((vol/hrs-br)/br)*100:0;
  const pm5=p.priceChange?.m5||0,p1h=p.priceChange?.h1||0,p6h=p.priceChange?.h6||0,p24h=p.priceChange?.h24||0;
  const p2h=p1h+(p6h-p1h)*(1/5), p4h=p1h+(p6h-p1h)*(3/5), p12h=p6h+(p24h-p6h)*(6/18);
  const b24=p.txns?.h24?.buys||0, s24=p.txns?.h24?.sells||0;
  return{
    id:p.pairAddress, name:p.baseToken?.name||"?", symbol:p.baseToken?.symbol||"?",
    pair:`${p.baseToken?.symbol||"?"}/${p.quoteToken?.symbol||"?"}`,
    address:p.baseToken?.address||"", price:parseFloat(p.priceUsd)||0,
    mcap:p.marketCap||p.fdv||0, liq:p.liquidity?.usd||0,
    vm5,v1h,v2h,v4h,v6h,v12h,v24h,
    vg1h:vg(v1h,1),vg2h:vg(v2h,2),vg4h:vg(v4h,4),vg6h:vg(v6h,6),vg12h:vg(v12h,12),vg24h:0,
    pm5,p1h,p2h,p4h,p6h,p12h,p24h,
    b24,s24,txns:b24+s24,
    dex:p.dexId||"?", url:p.url||`https://dexscreener.com/solana/${p.pairAddress}`,
    createdAt:p.pairCreatedAt, imageUrl:p.info?.imageUrl||null,
    whale:null,
  };
}

// ═══ COMPONENTS ══════════════════════════════════════════════════════════════

function CB({v,s}){
  if(v==null||isNaN(v))return<span style={{color:"#4a5275",fontSize:s?10:12}}>—</span>;
  return<span style={{color:v>=0?"#00e99b":"#ff4d6a",fontWeight:600,fontSize:s?10:12,fontFamily:"var(--mono)"}}>{fmtPct(v)}</span>;
}

function VBar({v}){
  if(v==null||isNaN(v))return<span style={{color:"#4a5275",fontSize:10}}>—</span>;
  const w=Math.min(Math.abs(v),300)/3;
  return(
    <div style={{display:"flex",alignItems:"center",gap:4}}>
      <div style={{width:44,height:4,borderRadius:2,background:"#1a1f2e",overflow:"hidden",position:"relative"}}>
        <div style={{position:"absolute",left:v>=0?"50%":`${50-w}%`,width:`${w}%`,height:"100%",borderRadius:2,
          background:v>=0?"linear-gradient(90deg,#00e99b,#00c9ff)":"linear-gradient(90deg,#ff4d6a,#ff8a3d)",transition:"width 0.5s"}}/>
      </div>
      <span style={{fontSize:10,fontWeight:600,color:v>=0?"#00e99b":"#ff4d6a",fontFamily:"var(--mono)",minWidth:44}}>{fmtPct(v)}</span>
    </div>
  );
}

function TBar({b,s}){
  const t=(b||0)+(s||0);const bp=t?(b/t)*100:50;
  return(
    <div style={{display:"flex",flexDirection:"column",gap:2,minWidth:75}}>
      <div style={{display:"flex",justifyContent:"space-between",fontSize:9,fontFamily:"var(--mono)"}}>
        <span style={{color:"#00e99b"}}>{fmtN(b)}</span><span style={{color:"#ff4d6a"}}>{fmtN(s)}</span>
      </div>
      <div style={{display:"flex",height:3,borderRadius:2,overflow:"hidden"}}>
        <div style={{width:`${bp}%`,background:"#00e99b",transition:"width 0.5s"}}/>
        <div style={{width:`${100-bp}%`,background:"#ff4d6a",transition:"width 0.5s"}}/>
      </div>
    </div>
  );
}

function Star({a,onClick}){
  return<button onClick={e=>{e.stopPropagation();onClick()}} style={{background:"none",border:"none",cursor:"pointer",padding:2,fontSize:14,
    color:a?"#fbbf24":"#3a4057",transition:"all 0.2s",transform:a?"scale(1.15)":"scale(1)",
    filter:a?"drop-shadow(0 0 4px rgba(251,191,36,0.5))":"none"}}>{a?"★":"☆"}</button>;
}

function Avatar({t,sz=26}){
  const[e,setE]=useState(false);
  if(t.imageUrl&&!e)return<img src={t.imageUrl} alt="" style={{width:sz,height:sz,borderRadius:"50%",objectFit:"cover",flexShrink:0}} onError={()=>setE(true)}/>;
  const h=(t.symbol||"").charCodeAt(0)*7%360;
  return<div style={{width:sz,height:sz,borderRadius:"50%",flexShrink:0,
    background:`linear-gradient(135deg,hsl(${h},65%,50%),hsl(${(h+70)%360},65%,40%))`,
    display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:sz*0.4,color:"#fff"}}>{(t.symbol||"?")[0]}</div>;
}

function Spark({pos,w=65,h=22}){
  const pts=useMemo(()=>{let r=[];let y=h/2;for(let i=0;i<18;i++){y+=(pos?-0.3:0.3)+(Math.random()-0.5)*4;y=Math.max(2,Math.min(h-2,y));r.push(`${(i/17)*w},${y}`);}return r.join(" ")},[pos,w,h]);
  return<svg width={w} height={h}><polyline points={pts} fill="none" stroke={pos?"#00e99b":"#ff4d6a"} strokeWidth="1.3" strokeLinecap="round" opacity="0.7"/></svg>;
}

// ── Whale Alert Badge ────────────────────────────────────────────────────────
function WhaleBadge({a}){
  if(!a)return null;
  const up=a.type==="pump";
  return(
    <div style={{display:"inline-flex",alignItems:"center",gap:3,padding:"2px 6px",borderRadius:5,
      background:up?"#00e99b12":"#ff4d6a12",border:`1px solid ${up?"#00e99b35":"#ff4d6a35"}`,
      animation:"pulse 1.5s infinite",fontSize:9,fontWeight:700,fontFamily:"var(--mono)",color:up?"#00e99b":"#ff4d6a"}}>
      {up?"🐋 IN":"🐋 OUT"} {fmtPct(a.change)}
    </div>
  );
}

// ── Whale Toast Notifications ────────────────────────────────────────────────
function Toasts({items,onDismiss}){
  if(!items.length)return null;
  return(
    <div style={{position:"fixed",top:12,right:12,zIndex:2000,display:"flex",flexDirection:"column",gap:6,maxWidth:320}}>
      {items.slice(0,5).map((a,i)=>(
        <div key={i} onClick={()=>onDismiss(i)} style={{
          background:a.type==="pump"?"linear-gradient(135deg,#0a2018,#0d1a12)":"linear-gradient(135deg,#200a10,#1a0d12)",
          border:`1px solid ${a.type==="pump"?"#00e99b35":"#ff4d6a35"}`,borderRadius:10,padding:"10px 14px",
          cursor:"pointer",animation:"slideUp 0.3s ease",boxShadow:"0 8px 25px rgba(0,0,0,0.5)"}}>
          <div style={{display:"flex",alignItems:"center",gap:6,marginBottom:3}}>
            <span style={{fontSize:16}}>{a.type==="pump"?"🐋🟢":"🐋🔴"}</span>
            <span style={{fontWeight:700,fontSize:13,color:"#e8ecf5"}}>{a.symbol}</span>
            <span style={{fontWeight:700,fontSize:12,fontFamily:"var(--mono)",color:a.type==="pump"?"#00e99b":"#ff4d6a"}}>{fmtPct(a.change)}</span>
          </div>
          <div style={{fontSize:10,color:"#4a5275"}}>{fmtP(a.prev)} → {fmtP(a.now)} · {new Date(a.time).toLocaleTimeString()}</div>
        </div>
      ))}
    </div>
  );
}

// ── Expanded Detail Row ──────────────────────────────────────────────────────
function ExpRow({t}){
  const prices=[{l:"5m",v:t.pm5},{l:"1h",v:t.p1h},{l:"2h",v:t.p2h},{l:"4h",v:t.p4h},{l:"6h",v:t.p6h},{l:"12h",v:t.p12h},{l:"24h",v:t.p24h}];
  const vols=[{l:"1h",v:t.vg1h},{l:"2h",v:t.vg2h},{l:"4h",v:t.vg4h},{l:"6h",v:t.vg6h},{l:"12h",v:t.vg12h},{l:"24h",v:t.vg24h}];
  const rawVols=[{l:"5m",v:t.vm5},{l:"1h",v:t.v1h},{l:"2h",v:t.v2h},{l:"4h",v:t.v4h},{l:"6h",v:t.v6h},{l:"12h",v:t.v12h},{l:"24h",v:t.v24h}];
  const Box=({label,children})=>(
    <div style={{background:"#0c1028",borderRadius:7,padding:"5px 10px",border:"1px solid #151a35",minWidth:58,textAlign:"center"}}>
      <div style={{fontSize:9,color:"#3a4268",marginBottom:2}}>{label}</div>{children}
    </div>
  );
  return(
    <tr><td colSpan={15} style={{padding:0,background:"#080d1e"}}>
      <div style={{padding:"10px 16px 12px 50px",display:"flex",gap:24,flexWrap:"wrap",animation:"slideUp 0.2s ease",borderBottom:"1px solid #111530"}}>
        <div>
          <div style={{fontSize:9,color:"#4a5275",textTransform:"uppercase",letterSpacing:0.8,marginBottom:6,fontWeight:700}}>📈 Kenaikan Harga</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{prices.map(d=><Box key={d.l} label={d.l}><CB v={d.v} s/></Box>)}</div>
        </div>
        <div>
          <div style={{fontSize:9,color:"#4a5275",textTransform:"uppercase",letterSpacing:0.8,marginBottom:6,fontWeight:700}}>📊 Volume Growth</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{vols.map(d=><Box key={d.l} label={d.l}><CB v={d.v} s/></Box>)}</div>
        </div>
        <div>
          <div style={{fontSize:9,color:"#4a5275",textTransform:"uppercase",letterSpacing:0.8,marginBottom:6,fontWeight:700}}>💰 Volume</div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{rawVols.map(d=><Box key={d.l} label={d.l}><span style={{fontSize:11,fontWeight:600,fontFamily:"var(--mono)",color:"#8892b0"}}>{fmt(d.v)}</span></Box>)}</div>
        </div>
        <div style={{display:"flex",alignItems:"flex-end"}}>
          <a href={t.url} target="_blank" rel="noopener noreferrer" style={{padding:"5px 12px",borderRadius:7,background:"#00e99b12",border:"1px solid #00e99b25",color:"#00e99b",fontSize:11,fontWeight:600,textDecoration:"none"}}>DexScreener ↗</a>
        </div>
      </div>
    </td></tr>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
// MAIN APP
// ═════════════════════════════════════════════════════════════════════════════
export default function Screener(){
  const[tokens,setTokens]=useState([]);
  const[wl,setWl]=useState(()=>{if(typeof window!=="undefined"){try{return new Set(JSON.parse(localStorage.getItem("ss-wl")||"[]"))}catch{return new Set()}}return new Set()});
  const[search,setSearch]=useState("");const[si,setSi]=useState("");
  const[sk,setSk]=useState("v24h");const[sd,setSd]=useState("desc");
  const[tab,setTab]=useState("all");const[expId,setExpId]=useState(null);
  const[loading,setLoading]=useState(true);const[err,setErr]=useState(null);
  const[lastUp,setLastUp]=useState(null);const[searching,setSearching]=useState(false);
  const[wAlerts,setWAlerts]=useState([]);const[toasts,setToasts]=useState([]);
  const prev=useRef({});const sTimer=useRef(null);

  useEffect(()=>{if(typeof window!=="undefined")localStorage.setItem("ss-wl",JSON.stringify([...wl]))},[wl]);

  const detectWhales=useCallback((tks)=>{
    const p=prev.current;const al=[];
    for(const t of tks){
      const old=p[t.address];
      if(old&&old>0&&t.price>0){
        const ch=((t.price-old)/old)*100;
        if(Math.abs(ch)>=5){
          const a={type:ch>0?"pump":"dump",symbol:t.symbol,address:t.address,change:ch,prev:old,now:t.price,time:Date.now()};
          al.push(a);t.whale=a;
        }
      }
      p[t.address]=t.price;
    }
    if(al.length){setToasts(pr=>[...al,...pr].slice(0,10));setWAlerts(pr=>[...al,...pr].slice(0,50))}
    prev.current=p;
  },[]);

  const fetchTokens=useCallback(async()=>{
    try{
      setErr(null);const res=[];const seen=new Set();
      const r1=await fetch(`/api/dex?addresses=${SOLANA_TOKENS.join(",")}`);
      if(r1.ok){const d=await r1.json();for(const p of(d.pairs||[])){if(p.chainId==="solana"&&p.baseToken?.address&&!seen.has(p.baseToken.address)){seen.add(p.baseToken.address);res.push(parsePair(p))}}}
      for(const q of SEARCH_Q){try{const r=await fetch(`/api/dex?search=${encodeURIComponent(q)}`);if(r.ok){const d=await r.json();for(const p of(d.pairs||[])){if(p.baseToken?.address&&!seen.has(p.baseToken.address)){seen.add(p.baseToken.address);res.push(parsePair(p))}}}}catch{}}
      if(res.length>0){detectWhales(res);setTokens(res);setLastUp(new Date())}
      else if(tokens.length===0)throw new Error("No data");
      setLoading(false);
    }catch{setErr("Gagal mengambil data. Coba refresh.");setLoading(false)}
  },[detectWhales]);

  useEffect(()=>{fetchTokens();const iv=setInterval(fetchTokens,15000);return()=>clearInterval(iv)},[fetchTokens]);

  const handleSearch=useCallback(v=>{
    setSi(v);setSearch(v);
    if(sTimer.current)clearTimeout(sTimer.current);
    if(v.length<2)return;
    sTimer.current=setTimeout(async()=>{
      setSearching(true);
      try{const r=await fetch(`/api/dex?search=${encodeURIComponent(v)}`);if(r.ok){const d=await r.json();const seen=new Set(tokens.map(t=>t.address));const n=[];for(const p of(d.pairs||[])){if(p.baseToken?.address&&!seen.has(p.baseToken.address)){seen.add(p.baseToken.address);n.push(parsePair(p))}}if(n.length)setTokens(pr=>[...pr,...n])}}catch{}
      setSearching(false);
    },500);
  },[tokens]);

  const toggleWl=useCallback(id=>{setWl(p=>{const n=new Set(p);n.has(id)?n.delete(id):n.add(id);return n})},[]);
  const handleSort=k=>{if(sk===k)setSd(d=>d==="asc"?"desc":"asc");else{setSk(k);setSd("desc")}};
  const dismissToast=useCallback(i=>{setToasts(p=>p.filter((_,idx)=>idx!==i))},[]);

  const filtered=useMemo(()=>{
    let l=[...tokens];
    if(search){const q=search.toLowerCase();l=l.filter(t=>t.name.toLowerCase().includes(q)||t.symbol.toLowerCase().includes(q)||t.address.toLowerCase().includes(q))}
    if(tab==="watchlist")l=l.filter(t=>wl.has(t.id));
    else if(tab==="gainers")l=l.filter(t=>t.p24h>0);
    else if(tab==="losers")l=l.filter(t=>t.p24h<0);
    else if(tab==="whale")l=l.filter(t=>t.whale);
    if(tab==="gainers")l.sort((a,b)=>b.p24h-a.p24h);
    else if(tab==="losers")l.sort((a,b)=>a.p24h-b.p24h);
    else if(tab==="volume")l.sort((a,b)=>b.vg1h-a.vg1h);
    else if(tab==="whale")l.sort((a,b)=>Math.abs(b.whale?.change||0)-Math.abs(a.whale?.change||0));
    else{const m=sd==="asc"?1:-1;l.sort((a,b)=>((a[sk]||0)-(b[sk]||0))*m)}
    return l;
  },[tokens,search,tab,wl,sk,sd]);

  const SH=({l,f})=>{
    const a=sk===f&&!["gainers","losers","volume","whale"].includes(tab);
    return<th onClick={()=>handleSort(f)} style={{padding:"7px 6px",textAlign:"right",fontSize:9,textTransform:"uppercase",letterSpacing:0.5,cursor:"pointer",color:a?"#00e99b":"#4a5275",fontWeight:600,whiteSpace:"nowrap",userSelect:"none",borderBottom:"1px solid #141830",position:"sticky",top:0,background:"#0b0f22",zIndex:2}}>{l}{a?(sd==="desc"?" ↓":" ↑"):""}</th>;
  };
  const thB={padding:"7px 6px",fontSize:9,textTransform:"uppercase",letterSpacing:0.5,color:"#4a5275",fontWeight:600,borderBottom:"1px solid #141830",position:"sticky",top:0,background:"#0b0f22",zIndex:2,whiteSpace:"nowrap"};

  const tabList=[
    {k:"all",l:"All",i:""},
    {k:"watchlist",l:`WL${wl.size?` (${wl.size})`:""}`,i:"★ "},
    {k:"gainers",l:"Gainers",i:"🚀 "},
    {k:"losers",l:"Losers",i:"📉 "},
    {k:"volume",l:"Vol↑",i:"📊 "},
    {k:"whale",l:`Whale${wAlerts.length?` (${wAlerts.length})`:""}`,i:"🐋 "},
  ];

  return(
    <div style={{minHeight:"100vh",background:"linear-gradient(180deg,#080b18,#0a0e1f)",fontFamily:"'DM Sans',sans-serif",color:"#e8ecf5"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700;800&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        :root{--mono:'JetBrains Mono','Fira Code',monospace;--sans:'DM Sans',sans-serif}
        ::-webkit-scrollbar{width:5px;height:5px}::-webkit-scrollbar-track{background:#0b0f22}::-webkit-scrollbar-thumb{background:#1e2540;border-radius:3px}
        @keyframes fadeIn{from{opacity:0}to{opacity:1}}@keyframes slideUp{from{transform:translateY(8px);opacity:0}to{transform:translateY(0);opacity:1}}
        @keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}@keyframes shimmer{0%{background-position:200% 0}100%{background-position:-200% 0}}
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        tr:hover{background:#0d1225!important}a{color:inherit;text-decoration:none}
      `}</style>

      <Toasts items={toasts} onDismiss={dismissToast}/>

      {/* HEADER */}
      <header style={{padding:"10px 18px",borderBottom:"1px solid #141830",display:"flex",alignItems:"center",justifyContent:"space-between",flexWrap:"wrap",gap:8,background:"linear-gradient(180deg,#0d1128,#0b0f22)"}}>
        <div style={{display:"flex",alignItems:"center",gap:8}}>
          <div style={{width:32,height:32,borderRadius:8,background:"linear-gradient(135deg,#00e99b,#00c9ff)",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,fontSize:15,color:"#080b18",boxShadow:"0 0 16px rgba(0,233,155,0.2)"}}>S</div>
          <div>
            <div style={{fontWeight:800,fontSize:16,letterSpacing:-0.5}}>SolScan<span style={{color:"#00e99b"}}>DEX</span><span style={{fontSize:9,color:"#3a4268",fontWeight:400,marginLeft:5}}>v2</span></div>
            <div style={{fontSize:9,color:"#3a4268"}}>Solana Screener · Whale Detection · Live</div>
          </div>
        </div>
        <div style={{display:"flex",alignItems:"center",gap:8,flexWrap:"wrap"}}>
          {lastUp&&<div style={{display:"flex",alignItems:"center",gap:4,fontSize:9,color:"#4a5275"}}><div style={{width:5,height:5,borderRadius:"50%",background:"#00e99b",animation:"pulse 2s infinite",boxShadow:"0 0 5px rgba(0,233,155,0.5)"}}/>Live · {lastUp.toLocaleTimeString()}</div>}
          <div style={{fontSize:9,color:"#3a4268",padding:"2px 7px",borderRadius:4,background:"#0f1328",border:"1px solid #171d38"}}>{tokens.length} tokens</div>
          {wAlerts.length>0&&<div style={{fontSize:9,padding:"2px 7px",borderRadius:4,background:"#ff4d6a12",border:"1px solid #ff4d6a25",color:"#ff4d6a",fontWeight:600,animation:"pulse 2s infinite"}}>🐋 {wAlerts.length}</div>}
          <div style={{position:"relative"}}>
            <input type="text" placeholder="Search / CA..." value={si} onChange={e=>handleSearch(e.target.value)}
              style={{background:"#0f1328",border:"1px solid #1a2040",borderRadius:8,padding:"6px 10px 6px 28px",color:"#e8ecf5",fontSize:11,width:200,outline:"none",fontFamily:"var(--sans)"}}
              onFocus={e=>e.target.style.borderColor="#00e99b40"} onBlur={e=>e.target.style.borderColor="#1a2040"}/>
            <span style={{position:"absolute",left:9,top:"50%",transform:"translateY(-50%)",fontSize:12,color:"#3a4268"}}>
              {searching?<span style={{display:"inline-block",animation:"spin 1s linear infinite"}}>⟳</span>:"🔍"}
            </span>
          </div>
        </div>
      </header>

      {/* TABS */}
      <nav style={{padding:"7px 18px",display:"flex",gap:4,borderBottom:"1px solid #141830",overflowX:"auto"}}>
        {tabList.map(t=><button key={t.k} onClick={()=>setTab(t.k)} style={{padding:"5px 12px",borderRadius:6,border:"none",cursor:"pointer",fontSize:11,fontWeight:600,whiteSpace:"nowrap",color:tab===t.k?"#e8ecf5":"#4a5275",background:tab===t.k?"linear-gradient(135deg,#1a2245,#161d3a)":"transparent",transition:"all 0.2s"}}>{t.i}{t.l}</button>)}
      </nav>

      {err&&<div style={{margin:"10px 18px",padding:"10px 14px",background:"#1a0a0e",border:"1px solid #3d1520",borderRadius:8,display:"flex",alignItems:"center",justifyContent:"space-between"}}><span style={{color:"#ff6b8a",fontSize:11}}>⚠️ {err}</span><button onClick={fetchTokens} style={{background:"#2d1018",border:"1px solid #4d1828",borderRadius:6,padding:"4px 10px",color:"#ff8a9e",fontSize:10,fontWeight:600,cursor:"pointer"}}>Retry</button></div>}

      {/* TABLE */}
      <div style={{overflowX:"auto"}}>
        <table style={{width:"100%",borderCollapse:"collapse",minWidth:1200}}>
          <thead><tr>
            <th style={{...thB,width:32,padding:"7px 3px 7px 10px"}}/>
            <th style={{...thB,textAlign:"left",minWidth:120}}>Token</th>
            <SH l="Price" f="price"/><SH l="5m" f="pm5"/><SH l="1h" f="p1h"/><SH l="6h" f="p6h"/><SH l="24h" f="p24h"/>
            <th style={{...thB,textAlign:"center",width:65}}>Chart</th>
            <SH l="Vol 24h" f="v24h"/><SH l="VG 1h" f="vg1h"/>
            <SH l="Liq" f="liq"/><SH l="MCap" f="mcap"/>
            <th style={{...thB,textAlign:"center",width:80}}>Txns</th>
            <th style={{...thB,textAlign:"center",width:75}}>Whale</th>
            <th style={{...thB,textAlign:"center",width:22}}/>
          </tr></thead>
          <tbody>
            {loading?Array.from({length:12}).map((_,i)=><tr key={i}>{Array.from({length:15}).map((_,j)=><td key={j} style={{padding:"10px 6px"}}><div style={{height:10,borderRadius:3,width:j===1?80:45,background:"linear-gradient(90deg,#111530 25%,#1a1f3a 50%,#111530 75%)",backgroundSize:"200% 100%",animation:"shimmer 1.5s infinite"}}/></td>)}</tr>):
            filtered.length===0?<tr><td colSpan={15} style={{textAlign:"center",padding:45,color:"#3a4268",fontSize:12}}>
              {tab==="watchlist"?"Watchlist kosong.":tab==="whale"?"Belum ada whale alert.":search?`"${search}" tidak ditemukan.`:"Tidak ada data."}
            </td></tr>:
            filtered.map((t,idx)=>(
              <React.Fragment key={t.id}>
                <tr onClick={()=>setExpId(expId===t.id?null:t.id)} style={{
                  cursor:"pointer",borderBottom:expId===t.id?"none":"1px solid #0e1228",transition:"background 0.15s",
                  animation:`slideUp 0.2s ease ${Math.min(idx*0.012,0.3)}s both`,
                  background:t.whale?(t.whale.type==="pump"?"#00e99b05":"#ff4d6a05"):"transparent"}}>
                  <td style={{padding:"7px 3px 7px 10px",textAlign:"center"}}><Star a={wl.has(t.id)} onClick={()=>toggleWl(t.id)}/></td>
                  <td style={{padding:"7px 6px"}}><div style={{display:"flex",alignItems:"center",gap:7}}><Avatar t={t}/><div style={{minWidth:0}}><div style={{fontWeight:700,fontSize:11,color:"#e8ecf5",whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"}}>{t.symbol}</div><div style={{fontSize:9,color:"#3a4268",whiteSpace:"nowrap"}}>{t.pair}·{t.dex}</div></div></div></td>
                  <td style={{padding:"7px 6px",textAlign:"right",fontFamily:"var(--mono)",fontWeight:600,fontSize:11,color:"#e8ecf5"}}>{fmtP(t.price)}</td>
                  <td style={{padding:"7px 6px",textAlign:"right"}}><CB v={t.pm5} s/></td>
                  <td style={{padding:"7px 6px",textAlign:"right"}}><CB v={t.p1h} s/></td>
                  <td style={{padding:"7px 6px",textAlign:"right"}}><CB v={t.p6h} s/></td>
                  <td style={{padding:"7px 6px",textAlign:"right"}}><CB v={t.p24h} s/></td>
                  <td style={{padding:"7px 3px",textAlign:"center"}}><Spark pos={t.p24h>=0}/></td>
                  <td style={{padding:"7px 6px",textAlign:"right",fontFamily:"var(--mono)",fontWeight:500,fontSize:11,color:"#8892b0"}}>{fmt(t.v24h)}</td>
                  <td style={{padding:"7px 6px"}}><VBar v={t.vg1h}/></td>
                  <td style={{padding:"7px 6px",textAlign:"right",fontFamily:"var(--mono)",fontWeight:500,fontSize:11,color:"#8892b0"}}>{fmt(t.liq)}</td>
                  <td style={{padding:"7px 6px",textAlign:"right",fontFamily:"var(--mono)",fontWeight:500,fontSize:11,color:"#8892b0"}}>{fmt(t.mcap)}</td>
                  <td style={{padding:"7px 6px"}}><TBar b={t.b24} s={t.s24}/></td>
                  <td style={{padding:"7px 6px",textAlign:"center"}}><WhaleBadge a={t.whale}/></td>
                  <td style={{padding:"7px 6px",textAlign:"center",fontSize:10,color:"#3a4268"}}>{expId===t.id?"▲":"▼"}</td>
                </tr>
                {expId===t.id&&<ExpRow t={t}/>}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>

      <footer style={{padding:"10px 18px",borderTop:"1px solid #141830",display:"flex",justifyContent:"space-between",fontSize:9,color:"#2e3555",flexWrap:"wrap",gap:5}}>
        <span>{filtered.length}/{tokens.length} tokens · Klik row → detail multi-timeframe</span>
        <span>DexScreener API · Refresh 15s · Whale ≥5%/cycle</span>
      </footer>
    </div>
  );
}
