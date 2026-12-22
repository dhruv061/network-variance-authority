import React, {useEffect, useId, useRef, useState} from 'react'
import {BookOpen, Boxes, Cloud, Database, Info, Menu, Moon, Network, PanelLeftClose, PanelLeftOpen, Server, Sun, Waypoints, X} from 'lucide-react'
import {capacity, number} from './inventory.mjs'
import {Diagram, Logo} from './art.jsx'

export const tabs = {
  networks: ['Networks', Network, 'Network inventory', 'Manage private IPv4 ranges across your clouds.', 'Each network is one private subnet. Enter a CIDR such as 10.20.0.0/24. NVA checks the full range against RFC 1918 and all your saved networks, even those hidden by filters.'],
  mappings: ['VPN mappings', Waypoints, 'VPN mappings', 'Match each WireGuard IP to its Pritunl server and destination VM.', 'A mapping records which VM uses a WireGuard tunnel IP. You can save it without a network. Link a network if you want to check the VM’s separate network address against its usable range.'],
  clouds: ['Cloud providers', Cloud, 'Cloud providers', 'Set how many addresses each provider reserves per subnet.', 'A provider groups networks under a name and logo. Changes to its first and last reserved address counts affect all its subnets. Check configurable counts against your actual allocation pools.']
}

const themeKey = 'netspace-theme'
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]').content = theme==='dark' ? '#151515' : '#f8f6f2'
}
applyTheme(localStorage.getItem(themeKey)==='dark' ? 'dark' : 'light')

export function ThemeSwitch() {
  const [dark,setDark] = useState(document.documentElement.dataset.theme==='dark')
  const next = dark ? 'light' : 'dark'
  const label = `Switch to ${next} mode`
  return <button className="theme-switch" title={label} aria-label={label} onClick={()=>{
    applyTheme(next)
    localStorage.setItem(themeKey,next)
    setDark(!dark)
  }}>{dark?<Sun/>:<Moon/>}</button>
}

export function Help({label, children}) {
  const id = useId()
  const panel = useRef(null)
  function position(event) {
    const anchor = event.currentTarget.getBoundingClientRect()
    const width = Math.min(310, window.innerWidth - 32)
    const left = Math.max(16, Math.min(anchor.left - 18, window.innerWidth - width - 16))
    const above = anchor.bottom > window.innerHeight / 2
    const edge = above ? window.innerHeight - anchor.top : anchor.bottom
    Object.assign(panel.current.style, {
      width: `${width}px`, left: `${left}px`,
      top: above ? 'auto' : `${edge + 6}px`,
      bottom: above ? `${edge + 6}px` : 'auto',
      maxHeight: `${window.innerHeight - edge - 22}px`
    })
  }
  return <>
    <button className="icon info" aria-label={`About ${label}`} popoverTarget={id} onClick={position}><Info/></button>
    <div className="explanation" id={id} ref={panel} popover="auto" role="note" aria-label={label}>
      <div><b>{label}</b><button className="icon" aria-label="Close explanation" popoverTarget={id} popoverTargetAction="hide"><X/></button></div>
      <p>{children}</p>
    </div>
  </>
}

function Brand({onHome}) {
  return <button type="button" className="brand" onClick={onHome} aria-label="NVA home — Networks">
    <img src="/nva.svg" width="38" height="38" alt=""/>
    <div>NVA<small>Network Variance Authority</small></div>
  </button>
}

function Navigation({group, data, select}) {
  return <nav aria-label="Workspace">
    {Object.entries(tabs).map(([key,[label,Mark]]) => <button key={key} aria-label={label} title={label} aria-current={key===group?'page':undefined} onClick={()=>select(key)}>
      <Mark/><span>{label}</span><small aria-hidden="true">{data[key].length}</small>
    </button>)}
  </nav>
}

function CloudFilters({group,data,selected,onSelect}) {
  if (group==='clouds' || group==='docs') return null
  const networks = new Map(data.networks.map(network=>[network.id,network.cloud]))
  const counts = new Map()
  for (const row of data[group]) {
    const id = row.cloud || networks.get(row.network)
    if (id) counts.set(id,(counts.get(id) || 0)+1)
  }
  if (!counts.size) return null
  const clouds = data.clouds.filter(cloud=>counts.has(cloud.id)).sort((left,right)=>left.name.localeCompare(right.name))
  return <div className="cloud-shortcuts" role="group" aria-label="Cloud shortcuts">
    <h2>Filter by cloud</h2>
    {clouds.map(cloud=><button key={cloud.id} aria-label={`Filter by ${cloud.name}`} aria-pressed={selected===cloud.id} onClick={()=>onSelect(selected===cloud.id?'':cloud.id)}>
      <Logo cloud={cloud}/><span>{cloud.name}</span><small>{counts.get(cloud.id)}</small>
    </button>)}
  </div>
}

export function Sidebar({group,data,switchTab,selectedCloud,filterCloud}) {
  const [collapsed,setCollapsed] = useState(()=>localStorage.getItem('sidebar')==='closed')
  const drawer = useRef(null)
  useEffect(()=>{
    const desktop = matchMedia('(min-width: 901px)')
    const close = ()=>drawer.current.close()
    desktop.addEventListener('change',close)
    return ()=>desktop.removeEventListener('change',close)
  },[])
  function toggle() {
    localStorage.setItem('sidebar',collapsed?'open':'closed')
    setCollapsed(!collapsed)
  }
  function select(key) {
    drawer.current.close()
    switchTab(key)
    window.scrollTo(0,0)
  }
  const links = <Navigation {...{group,data,select}}/>
  const shortcuts = <CloudFilters group={group} data={data} selected={selectedCloud} onSelect={cloud=>{
    filterCloud(cloud)
    drawer.current.close()
    window.scrollTo(0,0)
  }}/>
  const local = <div className="side-bottom">
    <nav aria-label="Resources"><button aria-label="Docs" title="Docs" aria-current={group==='docs'?'page':undefined} onClick={()=>select('docs')}><BookOpen/><span>Docs</span></button></nav>
    <div className="local" title="Local workspace"><Database/><span>Local workspace<small>Stored on this Mac</small></span></div>
  </div>
  return <>
    <aside className={'sidebar'+(collapsed?' collapsed':'')}>
      <div className="side-head">{!collapsed && <Brand onHome={()=>select('networks')}/>}<button className="icon toggle" aria-expanded={!collapsed} aria-label={collapsed?'Expand sidebar':'Collapse sidebar'} onClick={toggle}>{collapsed?<PanelLeftOpen/>:<PanelLeftClose/>}</button></div>
      {links}{!collapsed && shortcuts}{local}
    </aside>
    <header className="mobile-head"><button className="icon" aria-label="Open sidebar" aria-haspopup="dialog" onClick={()=>drawer.current.showModal()}><Menu/></button><Brand onHome={()=>select('networks')}/></header>
    <dialog className="drawer" aria-label="Navigation" ref={drawer} onClick={event=>{if(event.clientX>event.currentTarget.getBoundingClientRect().right) drawer.current.close()}}>
      <div className="side-head"><Brand onHome={()=>select('networks')}/><button className="icon" aria-label="Close sidebar" onClick={()=>drawer.current.close()}><X/></button></div>
      {links}{shortcuts}{local}
    </dialog>
  </>
}

function breakdown(data,group,cloudById) {
  if (group==='networks') {
    const blocks = data.networks.map(item=>capacity(item,cloudById.get(item.cloud)))
    const providerCount = new Set(data.networks.map(item=>item.cloud)).size
    const total = key=>blocks.reduce((sum,block)=>sum+block[key],0)
    return {
      icon: Boxes, label:'Total IPs', count:total('total'),
      context:`${blocks.length} network${blocks.length===1?'':'s'} · ${providerCount} cloud provider${providerCount===1?'':'s'}`,
      help:'All IPv4 addresses across your saved subnets, including reserved ones. A /24 contains 256 addresses. Filters only change the records below.',
      chart:'IP capacity', empty:'Add a network to see capacity',
      segments:[
        ['Usable IPs',total('usable'),'Total IPs minus provider reservations. This is capacity, not a count of free addresses. It includes IPs already assigned to VMs.'],
        ['Reserved IPs',total('reserved'),'Addresses excluded from each subnet by its provider policy. For example, standard Azure reserves the first four and last one.']
      ]
    }
  }
  if (group==='mappings') {
    const linked = data.mappings.filter(item=>item.network)
    const servers = new Set(data.mappings.map(item=>item.server)).size
    const totalIPs = data.mappings.reduce((sum,item)=>sum+(item.tunnels?.length || 1),0)
    return {
      icon: Server, label:'WireGuard IPs', count:totalIPs,
      context:servers+' Pritunl server'+(servers===1?'':'s'),
      help:'Each mapping records a private WireGuard IP and its destination VM. These are inventory records, not live connection counts.',
      chart:'Network links', empty:'No mappings yet',
      segments:[
        ['Linked',linked.length,'Mappings with a destination subnet. When provided, the VM address must be in the usable range of that subnet.'],
        ['Standalone',data.mappings.length-linked.length,'Mappings saved independently, without a link to the network inventory.']
      ]
    }
  }
  const enabled = data.clouds.filter(item=>item.enabled!==false).length
  const providers = new Set(data.networks.map(item=>item.cloud)).size
  return {
    icon:Cloud, label:'Providers', count:data.clouds.length,
    context:providers+' used by saved networks',
    help:'All provider profiles, including built-in and custom clouds. The switches below control which providers appear in Add network.',
    chart:'Provider visibility', empty:'No providers yet',
    segments:[
      ['Enabled',enabled,'These providers appear when you add a new network.'],
      ['Off',data.clouds.length-enabled,'These providers are hidden from new entries. Existing networks, linked VMs and reservations stay intact.']
    ]
  }
}

export function Overview({data,group,cloudById}) {
  const {icon:Icon,label,count,context,help,chart,empty,segments} = breakdown(data,group,cloudById)
  const ratio = count ? segments[0][1]/count : 0
  const percentage = new Intl.NumberFormat('en-US',{style:'percent',maximumFractionDigits:1}).format(ratio)
  return <section className="overview" aria-label="Inventory totals">
    <Diagram/>
    <div className="main-total">
      <div className="metric-label"><Icon/>{label}<Help label={label}>{help}</Help></div>
      <strong>{number(count)}</strong>
      <small>{context}</small>
    </div>
    <div className="breakdown">
      <div className="chart-heading"><b>{chart}</b>{count>0 && <span>{percentage} {group==='networks'?'usable':segments[0][0].toLowerCase()}</span>}</div>
      <div className={'bar'+(count?'':' blank')} aria-hidden="true"><div style={{width:ratio*100+'%'}}/></div>
      <div className="legend">{segments.map(([name,value,description])=><div key={name} className="metric-label">
        <i aria-hidden="true"/><b>{number(value)}</b>{name}<Help label={name}>{description}</Help>
      </div>)}</div>
      {!count && <small className="empty-chart">{empty}</small>}
    </div>
  </section>
}
