import React from 'react'

export function Logo({cloud}) {
  if (cloud.logo) return <img className="logo" width="40" height="40" src={cloud.logo} alt="" />
  const marks = {
    aws: <><text x="1" y="21" fontSize="18" fontWeight="600" fill="#232f3e">aws</text><path d="M3 25Q18 34 32 24M27 24l6-1-2 5" fill="none" stroke="#f90" strokeWidth="2" strokeLinecap="round"/></>,
    oracle: <rect x="3" y="10" width="30" height="16" rx="8" fill="none" stroke="#d63820" strokeWidth="4.5"/>,
    digitalocean: <path fill="#087aff" d="M18 34v-7a9 9 0 1 0-9-9H2a16 16 0 1 1 16 16Zm-7-14h7v7h-7Zm-5 7h5v5H6Zm-4-4h4v4H2Z"/>,
    hetzner: <path fill="#d61942" d="M6 4h8v10h9V4h8v28h-8V21h-9v11H6Z"/>,
    vultr: <><path fill="#0879ef" d="M1 5h12l13 24-3 5h-7Z"/><path fill="#51bcff" d="M17 5h12l6 11-6 10Z"/></>,
    alibaba: <path d="M13 7H7Q3 7 3 12v12q0 5 4 5h6M23 7h6q4 0 4 5v12q0 5-4 5h-6M12 18h12" stroke="#ff6900" strokeWidth="4" fill="none"/>,
    linode: <path d="m4 10 14-7 14 7-14 7Zm0 4 14 7 14-7v6l-14 7-14-7Zm0 10 14 7 14-7-14 11Z" fill="#099d72"/>,
    ibm: <text x="1" y="24" fontSize="16" fontWeight="850" fill="#155ab8">IBM</text>,
    azure: <><path fill="#0875c0" d="M12 3h11L12 33H1Z"/><path fill="#14539a" d="M12 21h18l5 12H24Z"/><path fill="#28aff2" d="M13 3h11l11 30H24Z"/></>,
    gcp: <g fill="none" strokeWidth="6.2"><path stroke="#ea4335" d="M8 16a11 11 0 0 1 19-5"/><path stroke="#4285f4" d="M25 9.3a11 11 0 0 1 4 8A6.6 6.6 0 0 1 26 30h-8"/><path stroke="#34a853" d="M18 30h-8a7.2 7.2 0 0 1-5-2"/><path stroke="#fbbc04" d="M5 28a7.2 7.2 0 1 1 11-9"/></g>,
    ovh: <path fill="#082c75" d="M1 19 10 4h7L7 22h6l5-9 5 9h6L19 4h7l9 15-8 13h-7l-2-4-2 4H9Z"/>,
    hostinger: <path fill="#673de6" d="M3 2l7 4v8h11l7 5H3Zm23 0 7 4v12l-7-5ZM3 19l7 5v10l-7-4Zm6 2h24v13l-7-4v-4H16Z"/>
  }
  return <span className={'logo '+cloud.id}>{marks[cloud.id] ? <svg viewBox="0 0 36 36" width="29" height="29" aria-hidden="true">{marks[cloud.id]}</svg> : cloud.name.slice(0,2).toUpperCase()}</span>
}

function Rack({left,top,scale=1,levels=3}) {
  return <g transform={`translate(${left} ${top}) scale(${scale})`}>
    <path d="M-65 5 0 38 65 5 0-28Z" fill="#ed7528" opacity=".23" stroke="#ffb36e"/>
    <path d="M-56 4 0 32 56 4 0-24Z" fill="#6b351d" stroke="#dd7738"/>
    {Array.from({length:levels},(_,index) => <g key={index} transform={`translate(0 ${-18*index})`}>
      <path d="M-43-12 0 10 43-12V2L0 24-43 2Z" fill="url(#front)" stroke="#ffa45f"/>
      <path d="M0 10 43-12V2L0 24Z" fill="#733519"/>
      <path d="M-43-12 0-34 43-12 0 10Z" fill="url(#top)" stroke="#ffd3a2" strokeWidth="1.25"/>
      <path d="M-35 -5l18 9" stroke="#ffebc2" strokeWidth="2" strokeLinecap="round"/>
      {[8,14,20].map(offset=><circle key={offset} cx={offset} cy={17-offset/2} r="1.6" fill="#ffde95"/>)}
    </g>)}
    <g transform={`translate(0 ${-11-18*(levels-1)})`} fill="none" stroke="#fff7e5" strokeWidth="2"><path d="M-16-1 0-9 16-1 0 7ZM-16 4 0 12 16 4"/></g>
  </g>
}

export function Diagram() {
  return <svg className="diagram" viewBox="0 0 450 150" aria-hidden="true">
    <defs>
      <pattern id="mesh" width="76" height="38" patternUnits="userSpaceOnUse"><path d="M0 0 76 38M0 38 76 0" stroke="#ffcb92" opacity=".16" strokeWidth=".7"/><circle r="1.5" cx="38" cy="19" fill="#ffc989" opacity=".35"/></pattern>
      <linearGradient id="top" x2="1" y2="1"><stop stopColor="#ffcd84"/><stop offset=".6" stopColor="#ef7a26"/><stop offset="1" stopColor="#c44c10"/></linearGradient>
      <linearGradient id="front"><stop stopColor="#ae4411"/><stop offset="1" stopColor="#f69948"/></linearGradient>
      <radialGradient id="glow"><stop stopColor="#da6f29" stopOpacity=".5"/><stop offset="1" stopColor="#ca510c" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="248" cy="92" rx="207" ry="125" fill="url(#glow)"/>
    <path d="M0 0H450V150H0Z" fill="url(#mesh)"/>
    <g fill="none" strokeLinejoin="round"><path id="links" d="M0 109 70 74 194 136 268 99 390 38 472 79M108-6 205 42 150 70 309 150M354 70 430 108 329 159M82 150 132 125 97 107 157 77" stroke="#e47832" strokeWidth="4" opacity=".38"/><use href="#links" stroke="#ffb66d" strokeWidth="1.5"/></g>
    {[[70,74],[194,136],[390,38],[205,42],[430,108],[97,107],[326,70]].map(([cx,cy]) => <g key={cx}><circle cx={cx} cy={cy} r="6" fill="#ff9035" opacity=".36"/><circle cx={cx} cy={cy} r="2.6" fill="#fff0bf"/></g>)}
    <Rack left={142} top={79} scale={.64} levels={2}/><Rack left={258} top={95} scale={1.02}/><Rack left={362} top={108} scale={.63} levels={2}/>
  </svg>
}
