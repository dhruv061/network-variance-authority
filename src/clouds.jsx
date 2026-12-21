import React, {useEffect,useRef,useState} from 'react'
import {BookOpen,Check,ChevronDown,CloudDownload,Copy,ExternalLink,LoaderCircle,Monitor,RefreshCw,ShieldCheck,Terminal,X} from 'lucide-react'
import {Logo} from './art.jsx'
import {ThemeSwitch} from './dashboard.jsx'
import {commands,review} from './clouds.mjs'
import {guides,manualGuide} from './guides.mjs'
import {number} from './inventory.mjs'

function renderInline(text) {
  return text.split(/(`[^`]+`)/g).map((part,index)=>part.startsWith('`')&&part.endsWith('`')
    ? <code key={index} className="inline-code">{part.slice(1,-1)}</code>
    : part)
}

function GuidePoints({items}) {
  const points = Array.isArray(items) ? items : [items]
  return <ul className="guide-points">{points.map((point,index)=><li key={index}>{renderInline(point)}</li>)}</ul>
}

export function CloudDocs({cloud,clouds,setDocs,start,notify}) {
  const [cli,setCli] = useState(false)
  const guide = Object.hasOwn(guides,cloud.id) ? guides[cloud.id] : manualGuide
  const live = Object.hasOwn(commands,cloud.id)
  const command = commands[cloud.id]
  const binary = command?.split(' ')[0]
  async function copy() {
    try { await navigator.clipboard.writeText(command); notify('Read-only command copied') }
    catch { notify('Select the command to copy it manually.') }
  }
  const fetchPoints = cli ? [
    'Start NVA with `npm start` in the configured shell.',
    'Click `Fetch networks` below or on the provider card.',
    'NVA runs the read-only query automatically and opens results for review.'
  ] : [
    'Portal permissions alone do not sign in NVA.',
    `Connect \`${binary}\` once using the CLI tab.`,
    'Click `Fetch networks` to read your subnets directly for review.'
  ]
  return <>
    <div className="page-title"><div><h1>Cloud connection docs</h1><p>Read private IPv4 ranges without changing your cloud.</p></div><div className="actions"><ThemeSwitch/></div></div>
    <section className="guide">
      <div className="guide-head">
        <div className="guide-provider">
          <Logo cloud={cloud}/>
          <select aria-label="Provider guide" value={cloud.id} onChange={event=>setDocs(event.target.value)}>{clouds.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select>
          <ChevronDown aria-hidden="true"/>
        </div>
        {guide.url && <a href={guide.url} target="_blank" rel="noreferrer">Provider reference <ExternalLink/></a>}
      </div>
      <div className="guide-options" role="group" aria-label="Connection method">
        <button aria-pressed={!cli} onClick={()=>setCli(false)}><Monitor/>1. Using Portal</button><button aria-pressed={cli} onClick={()=>setCli(true)}><Terminal/>2. Using CLI</button>
      </div>
      <ol className="guide-steps">
        <li><h2>Set up read-only access</h2><GuidePoints items={guide.access}/></li>
        <li><h2>{cli?'Configure the local CLI':'Check the account and scope'}</h2><GuidePoints items={cli?guide.cli:guide.portal}/></li>
        {live && <li><h2>Fetch networks automatically</h2>
          <GuidePoints items={fetchPoints}/>
          {cli && <div className="command"><code>{command}</code><button className="icon" onClick={copy} aria-label="Copy read-only command"><Copy/></button></div>}
        </li>}
      </ol>
      {live && <div className="guide-actions">{cloud.enabled ? <><button className="primary" onClick={()=>start(cloud)}><CloudDownload/>Fetch networks</button>{!cli && <button onClick={()=>setCli(true)}>Show CLI setup</button>}</> : <p>Turn this provider on in Cloud providers to fetch networks.</p>}</div>}
    </section>
    <p className="footnote"><ShieldCheck/>Use a dedicated read-only profile. Never paste credentials into NVA.</p>
  </>
}

export function FetchNetworks({cloud,networks,close,docs,save}) {
  const dialog = useRef(null)
  const [mode,setMode] = useState('checking')
  const [message,setMessage] = useState('')
  const [rows,setRows] = useState([])
  const [excluded,setExcluded] = useState(new Set())
  const [saving,setSaving] = useState(false)
  useEffect(()=>{
    const element = dialog.current
    element.showModal()
    return ()=>element.close()
  },[])
  function preview(items) {
    if (items.length>5000) {
      setMessage('Select a smaller scope with at most 5,000 networks and retry.')
      setMode('failed')
      return
    }
    const initial = review(items,cloud,networks)
    setExcluded(new Set(initial.flatMap((item,index)=>item.selected?[]:[index])))
    setRows(items)
    setMessage('')
    setMode('connected')
  }
  useEffect(()=>{
    if (mode!=='checking') return
    const controller = new AbortController()
    async function check() {
      try {
        const response = await fetch('/api/clouds/fetch',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({cloud:cloud.id}),signal:controller.signal})
        const result = await response.json()
        if (response.status===404) throw Error('Restart the NVA server to enable cloud imports.')
        if (!response.ok) throw Error(result.error)
        preview(result.rows)
      } catch (error) {
        if (!controller.signal.aborted) { setMessage(error.message); setMode('failed') }
      }
    }
    check()
    return ()=>controller.abort()
  },[cloud.id,mode])
  const items = review(rows,cloud,networks,excluded)
  const selected = items.filter(item=>item.selected)
  async function importSelected() {
    setSaving(true)
    try { await save(selected.map(({name,cidr})=>({id:crypto.randomUUID(),cloud:cloud.id,name,cidr}))) }
    catch (error) { setMessage(error.message); setSaving(false) }
  }
  return <dialog ref={dialog} className="fetch-dialog" aria-labelledby="fetch-title" onCancel={event=>saving?event.preventDefault():close()}>
    <div className="details-body">
      <header><Logo cloud={cloud}/><div><h2 id="fetch-title">Fetch networks</h2><small>{cloud.name}</small></div><button className="icon" aria-label="Close import" disabled={saving} onClick={close}><X/></button></header>
      <div key={mode} role="status" className={'checks connection '+(mode==='connected'?'valid':mode==='failed'?'invalid':'')}>
        <span className="signal">{mode==='connected'?<Check/>:mode==='failed'?<X/>:<LoaderCircle/>}</span>
        <div><h3>{mode==='connected'?'Connected · Read access verified':mode==='failed'?'Connection not verified':'Checking network read access…'}</h3>
          {mode==='failed'?message:mode==='connected'?'Only selected networks will be saved.':'Using the active CLI profile on the NVA server.'}</div>
      </div>
      {mode==='failed' && <div className="fetch-actions"><button className="primary" onClick={docs}><BookOpen/>Open connection docs</button><button onClick={()=>setMode('checking')}><RefreshCw/>Retry</button></div>}
      {mode==='connected' && <>
        <p className="review-count">{items.length?`${selected.length} of ${items.length} selected · First ${cloud.first} and last ${cloud.last} IPs reserved per subnet.`:'No IPv4 networks found. Check the selected cloud account and scope.'}</p>
        <div className="review-list">{items.map((item,index)=><label key={index}>
          <input type="checkbox" disabled={!!item.problem || saving} checked={item.selected} onChange={event=>{
            const next = new Set(excluded)
            if (event.target.checked) next.delete(index); else next.add(index)
            setExcluded(next)
          }}/>
          <span>{item.name}<code>{item.cidr}</code>{item.estimate && <small>No subnets · Treat the full address space as one subnet for an estimate</small>}</span>
          {item.problem?<small className="problem">{item.problem}</small>:<small>{number(item.usable)} usable</small>}
        </label>)}</div>
        <footer><button className="text" disabled={saving} onClick={()=>setMode('checking')}><RefreshCw/>Fetch again</button><button className="primary" disabled={saving || !selected.length} onClick={importSelected}>Import {selected.length} network{selected.length===1?'':'s'}</button></footer>
      </>}
      {message && mode!=='failed' && mode!=='checking' && <p role="alert">{message}</p>}
    </div>
  </dialog>
}
