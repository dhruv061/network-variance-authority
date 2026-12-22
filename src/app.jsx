import React, { useState, useRef, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowDownWideNarrow, ArrowRight, Check, ChevronDown, Cloud, CloudDownload, Copy, Download, HardDrive, LayoutGrid, List, ListFilter, Pencil, Plus, Search, Server, ShieldCheck, X } from 'lucide-react'
import '@fontsource-variable/inter'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './styles.css'
import { capacity, number, fixed, address, change } from './inventory.mjs'
import { Editor, titles, ProviderSwitch } from './editor.jsx'
import { Logo } from './art.jsx'
import { tabs, Help, Sidebar, Overview, ThemeSwitch } from './dashboard.jsx'
import { CloudDocs, FetchNetworks } from './clouds.jsx'
import { commands } from './clouds.mjs'

const initialFilters = { query: '', cloud: '', visibility: '', order: 'name' }
const examples = [['azure', 'production-vnet', '10.0.0.0/24'], ['gcp', 'staging-vpc', '172.16.0.0/20'], ['ovh', 'private-backend', '192.168.1.0/26']]

function CopyIP({ value, notify }) {
  return <button className="icon copy" aria-label={'Copy ' + value} onClick={async () => {
    try { await navigator.clipboard.writeText(value); notify('Copied ' + value) } catch { notify('Copy unavailable. Select the address to copy it.') }
  }}><Copy /></button>
}

function Toolbar({ filters, setFilters, data, group, list, setList }) {
  const set = (key, value) => setFilters({ ...filters, [key]: value })
  const search = useRef(null)
  useEffect(() => {
    function focusSearch(event) {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.metaKey || event.ctrlKey || event.key !== '/') return
      if (event.target.closest('input, textarea, select, [contenteditable]') || document.querySelector('dialog[open], :popover-open')) return
      event.preventDefault()
      search.current.select()
    }
    document.addEventListener('keydown', focusSearch)
    return () => document.removeEventListener('keydown', focusSearch)
  }, [])
  return <div className="toolbar">
    <div className="search"><Search /><input ref={search} type="search" name="search" aria-label="Search inventory" aria-keyshortcuts="/" placeholder={group === 'networks' ? 'Search networks or CIDR…' : group === 'clouds' ? 'Search providers…' : 'Search server, VM or IP…'} value={filters.query} onChange={event => set('query', event.target.value)} />
      {!filters.query && <kbd aria-hidden="true">/</kbd>}
    </div>
    {group === 'clouds' ? <div className="select-control"><ListFilter />
      <select aria-label="Filter by visibility" value={filters.visibility} onChange={event => set('visibility', event.target.value)}>
        <option value="">All providers</option><option value="enabled">Enabled</option><option value="off">Off</option>
      </select><ChevronDown />
    </div> : <div className="select-control"><Cloud />
      <select aria-label="Filter by cloud" value={filters.cloud} onChange={event => set('cloud', event.target.value)}>
        <option value="">All clouds</option>
        {group === 'mappings' && <option value="unlinked">No network</option>}
        {data.clouds.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select><ChevronDown />
    </div>}
    <div className="select-control sort"><ArrowDownWideNarrow />
      <select aria-label="Sort by" value={filters.order} onChange={event => set('order', event.target.value)}>
        <option value="name">Name A–Z</option><option value="reverse">Name Z–A</option>
        {group === 'networks' && <option value="size">Largest first</option>}
      </select><ChevronDown />
    </div>
    <div className="views" role="group" aria-label="Layout"><button className="icon" aria-label="Grid view" title="Grid view" aria-pressed={!list} onClick={() => setList(false)}><LayoutGrid /></button><button className="icon" aria-label="List view" title="List view" aria-pressed={list} onClick={() => setList(true)}><List /></button></div>
  </div>
}

function NetworkDetails({ network, provider, close, edit, notify }) {
  const dialog = useRef(null)
  const block = capacity(network, provider)
  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])
  return <dialog className="details" ref={dialog} aria-labelledby="network-title" onCancel={close} onClick={event => { if (event.target === dialog.current) close() }}>
    <div className="details-body">
      <header><Logo cloud={provider} /><div><h2 id="network-title">{network.name}</h2><small>{provider.name}</small></div><button className="icon" aria-label="Close details" onClick={close}><X /></button></header>
      <dl>
        <div><dt>Subnet CIDR</dt><dd><code>{network.cidr}</code><CopyIP value={network.cidr} notify={notify} /></dd></div>
        <div><dt>Full IP range</dt><dd><code>{address(block.start)} – {address(block.end)}</code></dd></div>
        <div><dt>Usable range</dt><dd><code>{address(block.low)} – {address(block.high)}</code></dd></div>
        <div><dt>Reservations</dt><dd>First {provider.first} · Last {provider.last}</dd></div>
      </dl>
      <div className="detail-counts">{[['Total IPs', block.total], ['Usable', block.usable], ['Reserved', block.reserved]].map(([label, value]) => <span key={label}><small>{label}</small><b>{number(value)}</b></span>)}</div>
      <footer><button onClick={close}>Close</button><button className="primary" onClick={edit}><Pencil />Edit network</button></footer>
    </div>
  </dialog>
}

const columns = {
  networks: ['Network', 'Subnet CIDR', 'IP capacity', 'Usable range'],
  mappings: ['Destination VM', 'WireGuard IP', 'Pritunl server → VM', 'VM network IP'],
  clouds: ['Cloud provider', 'Reservations', 'Policy', 'Visibility and actions']
}

function Records({ rows, group, data, cloudById, open, notify, list, setDetails, toggleProvider, saving, start }) {
  return <section className={'records ' + (list ? 'list ' : '') + group} aria-label={tabs[group][0]}>
    {list && <div className="list-head" aria-hidden="true">{columns[group].map(label => <span key={label}>{label}</span>)}</div>}
    {rows.map(row => {
      const network = group === 'mappings' ? data.networks.find(item => item.id === row.network) : group === 'networks' ? row : null
      const provider = network ? cloudById.get(network.cloud) : row
      const live = Object.hasOwn(commands, row.id)
      const block = network && capacity(network, provider)
      const count = data.networks.filter(item => item.cloud === row.id).length
      const subtitle = group === 'clouds' ? count + ' network' + (count === 1 ? '' : 's') : group === 'networks' ? provider.name : network ? provider.name + ' · ' + network.name : 'Standalone mapping'
      return <article key={row.id}>
        <div className="identity">
          {group === 'mappings' && !network ? <span className="logo"><HardDrive /></span> : <Logo cloud={provider} />}
          <div><h2>{group === 'networks' ? <button className="show-details" aria-haspopup="dialog" aria-label={'View ' + row.name} onClick={() => setDetails(row)}>{row.name}</button> : row.name || row.vm}</h2><small>{subtitle}</small></div>
        </div>
        <button className="icon edit" aria-label={'Edit ' + (row.name || row.vm)} onClick={() => open(group, row)}><Pencil /></button>
        {group === 'networks' ? <>
          <div className="cidr"><small>Subnet CIDR</small><code>{row.cidr}</code><CopyIP value={row.cidr} notify={notify} /><span className="badge"><Check />Valid</span></div>
          <div className="numbers"><span><b>{number(block.usable)}</b> usable</span><span><b>{number(block.reserved)}</b> reserved</span></div>
          <div className="meta"><span>Usable range</span><code>{address(block.low)} – {address(block.high)}</code></div>
        </> : group === 'mappings' ? <>
          <div className="cidr tunnels-list">
            <div className="tunnel-head"><span>WireGuard IP{row.tunnels.length > 1 ? 's' : ''}</span><span>Port access</span></div>
            {row.tunnels.map((tunnel, index) => <div className="tunnel-cols" key={index}>
              <span className="tunnel-ip"><code>{tunnel.ip}</code><CopyIP value={tunnel.ip} notify={notify} /></span>
              <div className="tunnel-access">
                <span className="tunnel-ports">{tunnel.port || '—'}</span>
                {tunnel.desc && <span className="tunnel-desc">{tunnel.desc}</span>}
              </div>
            </div>)}
          </div>
          <div className="path"><span><Server />{row.server}</span><ArrowRight /><span><HardDrive />{row.vm}</span></div>
          <div className="meta"><span>VM network IP</span><code>{row.dest || 'Not specified'}</code></div>
        </> : <>
          <div className="policy"><strong>{row.first + row.last} reserved</strong> per subnet</div>
          <div className="hint">First {row.first} · Last {row.last} <span className="policy-type">{fixed(row.id) ? 'Fixed policy' : 'Configurable'}</span></div>
          <div className="meta"><ProviderSwitch cloud={row} disabled={saving} onChange={enabled => toggleProvider(row, enabled)} />{row.enabled !== false ? <>
            {live && <button className="text" aria-label={`Fetch ${row.name} networks`} disabled={saving} onClick={() => start(row)}><CloudDownload />Fetch</button>}
            <button className="text" onClick={() => open('networks', null, { cloud: row.id })}><Plus />Add network</button></> : <span>Hidden from new networks</span>}</div>
        </>}
      </article>
    })}</section>
}

function Workspace({ initial }) {
  const [{ data, revision, defaults: serverDefaults }, setInventory] = useState(initial)
  const [group, setGroup] = useState(() => {
    const saved = localStorage.getItem('tab')
    return ['networks', 'mappings', 'clouds'].includes(saved) ? saved : 'networks'
  })
  const [filters, setFilters] = useState(initialFilters)
  const [list, setList] = useState(localStorage.getItem('layout') === 'list')
  const [editor, setEditor] = useState(null)
  const [details, setDetails] = useState(null)
  const [docs, setDocs] = useState(() => localStorage.getItem('tab') === 'docs' ? initial.data.clouds[0].id : null)
  const [source, setSource] = useState(null)
  function start(cloud) { setSource({ cloud }) }
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState('')
  const timer = useRef(null)
  function notify(message) { clearTimeout(timer.current); setToast(message); timer.current = setTimeout(() => setToast(''), 2600) }
  function switchTab(key) {
    localStorage.setItem('tab', key)
    if (key === 'docs') return setDocs(docs || data.clouds[0].id)
    setDocs(null); setGroup(key); setFilters(initialFilters); setEditor(null)
  }
  function open(key, row, seed) { setEditor({ group: key, row, seed }) }
  async function save(next, message) {
    const result = await fetch('/api/inventory', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ revision, data: next }) })
    const body = await result.json()
    if (!result.ok) throw Error(body.error)
    setInventory(previous => ({ ...previous, data: next, revision: body.revision }))
    if (editor) switchTab(editor.group)
    notify(message)
  }
  async function toggleProvider(row, enabled) {
    setSaving(true)
    try {
      await save(change(data, 'clouds', { ...row, enabled }), `${row.name} turned ${enabled ? 'on' : 'off'}`)
    } catch (error) { notify(error.message) } finally { setSaving(false) }
  }
  const cloudById = new Map(data.clouds.map(item => [item.id, item]))
  const networkById = new Map(data.networks.map(item => [item.id, item]))
  const rows = data[group].filter(item => {
    if (filters.visibility && (item.enabled === false ? 'off' : 'enabled') !== filters.visibility) return false
    const network = networkById.get(item.network)
    const cloud = network?.cloud || item.cloud || 'unlinked'
    const tunnelText = (item.tunnels || []).flatMap(t => [t.ip, t.port, t.desc])
    const haystack = [item.name, item.cidr, item.server, item.source, ...tunnelText, item.vm, item.dest, network?.name, network?.cidr, cloudById.get(cloud)?.name].join(' ').toLowerCase()
    return (!filters.cloud || filters.cloud === cloud) && haystack.includes(filters.query.trim().toLowerCase())
  }).sort((left, right) => {
    if (filters.order === 'size') return Number(left.cidr.split('/')[1]) - Number(right.cidr.split('/')[1])
    return (filters.order === 'reverse' ? -1 : 1) * (left.name || left.vm).localeCompare(right.name || right.vm)
  })
  const filtered = filters.query || filters.cloud || filters.visibility
  const [, Icon, title, description, help] = tabs[group]
  function exportFile() {
    const anchor = document.createElement('a')
    anchor.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })); anchor.download = 'nva-inventory.json'; anchor.click(); setTimeout(() => URL.revokeObjectURL(anchor.href), 2000)
  }
  return <>
    <a href="#content" className="skip">Skip to inventory</a>
    <div className="workspace">
      <Sidebar group={docs ? 'docs' : group} {...{ data, switchTab }} selectedCloud={filters.cloud} filterCloud={cloud => setFilters({ ...filters, cloud })} />
      <main className="wrap" id="content">
        {docs ? <CloudDocs cloud={cloudById.get(docs)} clouds={data.clouds} {...{ setDocs, start, notify }} /> : <>
          <div className="page-title"><div><div className="heading"><h1>{title}</h1><Help label={title}>{help}</Help></div><p>{description}</p></div><div className="actions"><ThemeSwitch /><button aria-label="Export inventory" title="Download all records as JSON" onClick={exportFile}><Download /><span>Export</span></button><button className="primary" onClick={() => open(group)}><Plus />Add {titles[group]}</button></div></div>
          <Overview key={group} {...{ data, group, cloudById }} />
          <Toolbar {...{ group, data, filters, setFilters, list }} setList={value => { setList(value); localStorage.setItem('layout', value ? 'list' : 'grid') }} />
          {filtered && <div className="results"><span role="status">{rows.length} of {data[group].length} shown</span><button className="text" onClick={() => setFilters(initialFilters)}><X />Clear filters</button></div>}
          {rows.length ? <Records {...{ rows, group, data, open, notify, cloudById, list, setDetails, toggleProvider, saving, start }} /> : filtered ? <div className="empty"><Search /><h2>No matches</h2><p>Try a different search or clear the filters.</p></div> : <div className="empty">
            <span className="empty-icon"><Icon /></span><h2>{group === 'networks' ? 'Add your first network' : 'No VPN mappings yet'}</h2>
            <p>{group === 'networks' ? 'Start with a blank network or customize one of these examples.' : 'Link a Pritunl WireGuard IP to the VM that uses it.'}</p>
            {group === 'networks' ? <div className="templates">{examples.filter(([cloud]) => cloudById.get(cloud)?.enabled).map(([cloud, name, cidr]) => <button key={cloud} onClick={() => open('networks', null, { cloud, name, cidr })}><Logo cloud={cloudById.get(cloud)} /><span>{cloudById.get(cloud).name}<code>{cidr}</code></span><ArrowRight /></button>)}</div> : <button className="primary" onClick={() => open('mappings')}><Plus />Add mapping</button>}
          </div>}
          {group === 'networks' && <p className="footnote"><ShieldCheck />RFC 1918 only · Each CIDR counts as one subnet. Usable IPs exclude reservations, not VM assignments.</p>}
          {group === 'clouds' && <p className="footnote">Configurable profiles start with the first and last addresses reserved. Adjust these estimates to match your allocation pools.</p>}
        </>}
      </main>
    </div>
    {source && <FetchNetworks {...source} networks={data.networks} close={() => setSource(null)} docs={() => {
      setDocs(source.cloud.id); setSource(null); window.scrollTo(0, 0)
    }} save={async additions => {
      await save({ ...data, networks: [...data.networks, ...additions] }, `Imported ${additions.length} network${additions.length === 1 ? '' : 's'}`)
      setSource(null); switchTab('networks'); window.scrollTo(0, 0)
    }} />}
    {details && <NetworkDetails network={details} provider={cloudById.get(details.cloud)} notify={notify} close={() => setDetails(null)} edit={() => { setDetails(null); open('networks', details) }} />}
    {editor && <Editor key={editor.group} {...{ data, editor, save, switchTab }} defaultServer={serverDefaults?.pritunlServer || ''} close={() => setEditor(null)} />}
    <div className={toast ? 'toast' : ''} role="status">{toast}</div>
  </>
}

const root = createRoot(document.getElementById('root'))
root.render(<p className="empty">Loading inventory…</p>)
fetch('/api/inventory').then(response => { if (!response.ok) throw Error(); return response.json() }).then(initial => root.render(<Workspace initial={initial} />)).catch(() => root.render(<div className="empty"><h2>Could not load local inventory</h2><button onClick={() => location.reload()}>Retry</button></div>))
