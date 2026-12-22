import React, { useEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronDown, CircleAlert, Cloud, FileImage, HardDrive, Plus, ShieldCheck, Trash2, X } from 'lucide-react'
import { capacity, address, change, fixed, number, defaults } from './inventory.mjs'
import { Logo } from './art.jsx'

export const titles = { networks: 'network', mappings: 'mapping', clouds: 'cloud' }

export function ProviderSwitch({ cloud, onChange, disabled }) {
  const enabled = cloud.enabled !== false
  return <button type="button" role="switch" className="provider-switch" aria-label={`Show ${cloud.name || 'provider'} in Add network`} aria-checked={enabled} disabled={disabled} onClick={() => onChange(!enabled)}>
    <span aria-hidden="true" />{enabled ? 'On' : 'Off'}
  </button>
}

function Checks({ block, problem, waiting, cloud }) {
  const valid = !problem && !waiting
  const Icon = waiting ? ShieldCheck : problem ? CircleAlert : Check
  return <aside className={'checks ' + (waiting ? '' : valid ? 'valid' : 'invalid')} aria-live="polite">
    <span key={String(valid)} className="signal"><Icon size={26} /></span>
    <h3>{waiting ? 'Network checks' : valid ? 'All checks passed' : 'Check this network'}</h3>
    <p>{waiting ? 'Enter a name and CIDR to check addressing and overlaps.' : problem || (cloud?.id === 'hostinger' ? 'Hostinger VPS · Public or private IP · No overlaps' : 'RFC 1918 private range · No overlaps')}</p>
    {block && <><dl>{[['Total IPs', block.total], ['Reserved IPs', block.reserved], ['Usable IPs', block.usable]].map(([label, count]) => <div key={label}><dt>{label}</dt><dd>{number(count)}</dd></div>)}</dl>
      <span>Usable range</span><code>{address(block.low)} – {address(block.high)}</code></>}
    {cloud && <small>{cloud.id === 'hostinger' && block?.prefix === 32 ? 'Single VPS IP (/32) · 0 reserved.' : `One subnet · First ${cloud.first} and last ${cloud.last} reserved.${!fixed(cloud.id) ? ' Configurable estimate. Confirm your provider’s policy.' : ''}`}</small>}
  </aside>
}

function ProviderFields({ draft, field, update, setError }) {
  const locked = fixed(draft.id)
  async function upload(event) {
    const file = event.target.files[0]
    if (!file) return
    event.target.value = ''
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 204800) return setError('Use a PNG, JPEG or WebP image up to 200 KB.')
    try {
      const bitmap = await createImageBitmap(file)
      bitmap.close()
      const reader = new FileReader()
      reader.onload = () => update('logo', reader.result)
      reader.readAsDataURL(file)
    } catch { setError('Cannot read this image. Choose another logo.') }
  }
  return <>{field('name', 'Cloud name', 'DigitalOcean')}
    <div className="upload"><Logo cloud={draft} /><label className="button"><FileImage /> Choose logo<input aria-label="Choose logo" type="file" accept="image/png,image/webp,image/jpeg" onChange={upload} /></label>{draft.logo && <button type="button" className="text" onClick={() => update('logo', '')}>Reset</button>}</div>
    <small>Optional · PNG, JPEG or WebP up to 200 KB</small>
    <div className="switch-line">Show in Add network<ProviderSwitch cloud={draft} onChange={value => update('enabled', value)} /></div>
    <div className="pair">{field('first', 'Reserve at start', '1', 'number', locked)}{field('last', 'Reserve at end', '1', 'number', locked)}</div>
    <small>{locked ? 'Standard subnet reservations are fixed for this provider.' : 'Include network, broadcast, gateway and other provider reservations. Defaults exclude only the first and last IP.'}</small>
  </>
}

function NetworkSelect({ networks, clouds, value, onChange }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const wrap = useRef(null)
  const cloudById = new Map(clouds.map(item => [item.id, item]))
  const selected = networks.find(item => item.id === value)
  const selectedCloud = selected && cloudById.get(selected.cloud)
  const needle = query.trim().toLowerCase()
  const visible = needle ? networks.filter(item => {
    const cloud = cloudById.get(item.cloud)?.name || ''
    return `${item.name} ${item.cidr} ${cloud}`.toLowerCase().includes(needle)
  }) : networks
  useEffect(() => {
    if (!open) { setQuery(''); return }
    const handle = event => { if (!wrap.current?.contains(event.target)) setOpen(false) }
    window.addEventListener('pointerdown', handle)
    return () => window.removeEventListener('pointerdown', handle)
  }, [open])
  return <div className="network-select" ref={wrap}>
    <button type="button" className="network-trigger" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(prev => !prev)}>
      {selectedCloud ? <Logo cloud={selectedCloud} /> : <span className="logo"><HardDrive /></span>}
      <span className="network-label">{selected ? `${selected.name} · ${selected.cidr}` : 'No linked network'}</span>
      <ChevronDown size={16} className="chevron" />
    </button>
    {open && <div className="network-menu" role="listbox" aria-label="Destination network">
      <input className="network-search" type="search" value={query} autoFocus placeholder="Type to filter networks…" onChange={event => setQuery(event.target.value)} />
      {!needle && <button type="button" role="option" aria-selected={!value} onClick={() => { onChange(''); setOpen(false) }}>
        <span className="logo"><HardDrive /></span>
        <span className="network-option-text"><b>No linked network</b></span>
      </button>}
      {visible.map(item => {
        const cloud = cloudById.get(item.cloud)
        return <button key={item.id} type="button" role="option" aria-selected={value === item.id} onClick={() => { onChange(item.id); setOpen(false) }}>
          <Logo cloud={cloud} />
          <span className="network-option-text"><b>{item.name}</b><small>{cloud?.name} · {item.cidr}</small></span>
        </button>
      })}
      {!visible.length && <span className="network-empty">No matching networks</span>}
    </div>}
  </div>
}

export function Editor({ data, editor, close, save, switchTab, defaultServer = '' }) {
  const { group, row, seed } = editor
  const isNetwork = group === 'networks', isCloud = group === 'clouds'
  const dialog = useRef(null)
  const providers = data.clouds.filter(item => item.enabled !== false || item.id === row?.cloud)
  const initialMapping = () => {
    if (!row) return { server: defaultServer, vm: '', network: '', dest: '', tunnels: [{ ip: '', port: '', desc: '' }] }
    const { source, ...rest } = row
    const tunnels = Array.isArray(rest.tunnels) && rest.tunnels.length ? rest.tunnels : [{ ip: source || '', port: '', desc: '' }]
    return { ...rest, tunnels }
  }
  const [draft, setDraft] = useState(() => isCloud ? (row || { id: crypto.randomUUID(), name: '', first: 1, last: 1, logo: '', enabled: true, ...seed }) : isNetwork ? (row || { id: crypto.randomUUID(), name: '', cloud: providers[0]?.id || '', cidr: '', ...seed }) : { ...(row ? initialMapping() : { id: crypto.randomUUID(), ...initialMapping() }), ...seed })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [dirty, setDirty] = useState(false)
  const title = (deleting ? 'Delete ' : row ? 'Edit ' : 'Add ') + titles[group]
  const unavailable = isNetwork && !providers.length
  useEffect(() => { const element = dialog.current; element.showModal(); return () => element.close() }, [])
  useEffect(() => {
    if (!dirty) return
    const warn = event => { event.preventDefault(); event.returnValue = true }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  function update(key, value) {
    setDraft(previous => ({ ...previous, [key]: value })); setDirty(true); setError('')
  }
  function field(key, label, example, type = 'text', disabled = false) {
    return <label>{label}<input name={key} value={draft[key]} disabled={disabled} type={type} min={type === 'number' ? '0' : undefined} maxLength={90} placeholder={example} autoComplete="off" spellCheck="false" onChange={event => update(key, event.target.value)} /></label>
  }
  function updateTunnel(index, key, value) {
    setDraft(previous => ({ ...previous, tunnels: previous.tunnels.map((t, i) => i === index ? { ...t, [key]: value } : t) })); setDirty(true); setError('')
  }
  function addTunnel() {
    setDraft(previous => ({ ...previous, tunnels: [...previous.tunnels, { ip: '', port: '', desc: '' }] })); setDirty(true); setError('')
  }
  function removeTunnel(index) {
    setDraft(previous => ({ ...previous, tunnels: previous.tunnels.filter((_, i) => i !== index) })); setDirty(true); setError('')
  }
  const clean = Object.fromEntries(Object.entries(draft).map(([key, value]) => [key, typeof value === 'string' ? value.trim() : key === 'tunnels' ? value.map(t => ({ ip: t.ip.trim(), port: String(t.port ?? '').trim(), desc: t.desc.trim() })) : value]))
  if (isCloud) for (const key of ['first', 'last']) clean[key] = clean[key] === '' ? NaN : Number(clean[key])
  const provider = data.clouds.find(item => item.id === draft.cloud)
  const network = data.networks.find(item => item.id === draft.network)
  const targetCloud = network && data.clouds.find(item => item.id === network.cloud)
  const target = network && capacity(network, targetCloud)
  let block, problem = '', updated
  try {
    if (isNetwork && !deleting) block = capacity(clean, provider)
    updated = change(data, group, clean, deleting)
  } catch (failure) { problem = failure.message }
  function cancel() {
    if (busy) return
    if (deleting) { setDeleting(false); setError(''); return }
    if (!dirty || window.confirm('Discard unsaved changes?')) close()
  }
  async function submit(event) {
    event.preventDefault()
    if (busy) return
    if (problem) return setError(problem)
    setBusy(true)
    try { await save(updated, `${isCloud ? 'Cloud' : isNetwork ? 'Network' : 'Mapping'} ${deleting ? 'deleted' : row ? 'updated' : 'added'}`) }
    catch (failure) { setError(failure.message); setBusy(false) }
  }
  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); cancel() }} aria-labelledby="edit-title" className={isNetwork && !deleting && !unavailable ? 'wide' : !isNetwork && !isCloud && !deleting ? 'wide-mapping' : ''}>
    <form onSubmit={submit} noValidate>
      <header><h2 id="edit-title">{title}</h2><button type="button" className="icon" aria-label="Close" onClick={cancel}><X /></button></header>
      {unavailable ? <div className="prerequisite"><Cloud /><p>Turn on a cloud provider before adding a network.</p><button type="button" className="primary" onClick={() => switchTab('clouds')}>Manage providers <ArrowRight /></button></div> : <>
        {deleting ? <p className="confirm">Delete <b>{row.name || `${row.server} → ${row.vm}`}</b> from your inventory? This cannot be undone.</p> : <div className="editor">
          <div className="fields">
            {isNetwork ? <>
              <label>Cloud provider<span className="cloud-select"><Logo cloud={provider} /><select name="cloud" value={draft.cloud} onChange={event => update('cloud', event.target.value)}>{providers.map(item => <option key={item.id} value={item.id}>{item.name}{item.enabled === false ? ' (off)' : ''}</option>)}</select></span></label>
              {field('name', 'Network name', 'production-east')}
              {field('cidr', 'Subnet CIDR', '10.20.0.0/24')}
              <small>Network address and prefix length, e.g. 192.168.1.0/25.</small>
            </> : isCloud ? <ProviderFields {...{ draft, field, update, setError }} /> : <>
              <div className="pair">
                {field('server', 'Pritunl server', 'vpn-east')}
                {field('vm', 'Destination VM', 'web-01')}
              </div>
              <div className="tunnels-group">
                <div className="tunnels-head">
                  <span>WireGuard private IPs</span>
                  <button type="button" className="icon add-tunnel" aria-label="Add WireGuard IP" title="Add WireGuard private IP" onClick={addTunnel}><Plus /></button>
                </div>
                {draft.tunnels.map((tunnel, index) => <div className="tunnel-row" key={index}>
                  <label>{index === 0 ? 'WireGuard private IP' : `WireGuard private IP ${index + 1}`}<input name={index === 0 ? 'source' : `source-${index + 1}`} value={tunnel.ip} maxLength={45} placeholder="10.77.0.2" autoComplete="off" spellCheck="false" onChange={event => updateTunnel(index, 'ip', event.target.value)} /></label>
                  <label>Port<textarea name={`port-${index + 1}`} rows={1} value={tunnel.port} maxLength={120} placeholder="22,443" autoComplete="off" spellCheck="false" onChange={event => { updateTunnel(index, 'port', event.target.value); event.target.style.height = 'auto'; event.target.style.height = `${event.target.scrollHeight}px` }} /></label>
                  <label>Description<input name={`desc-${index + 1}`} value={tunnel.desc} maxLength={60} placeholder="SSH / Admin" autoComplete="off" onChange={event => updateTunnel(index, 'desc', event.target.value)} /></label>
                  {draft.tunnels.length > 1 && <button type="button" className="icon remove-tunnel" aria-label={`Remove WireGuard IP ${index + 1}`} title="Remove" onClick={() => removeTunnel(index)}><Trash2 /></button>}
                </div>)}
                <small>The same tunnel IP is assigned on the destination VM. Port and description are optional.</small>
              </div>
              {data.networks.length > 0 && <label>Destination network (optional)<NetworkSelect networks={data.networks} clouds={data.clouds} value={draft.network} onChange={value => update('network', value)} /></label>}
              {field('dest', 'VM network IP (optional)', target ? address(target.low) : '10.20.0.4')}
              {target && <small>Usable: {address(target.low)} – {address(target.high)}</small>}
            </>}
          </div>
          {isNetwork && <Checks cloud={provider} block={block} waiting={!clean.cidr && !error} problem={problem} />}
        </div>}
        {error && <p className="error" role="alert">{error}</p>}
        <footer>{row && !deleting && !(isCloud && defaults.some(item => item.id === row.id)) && <button className="danger text" type="button" onClick={() => { setDeleting(true); setError('') }}><Trash2 />Delete</button>}
          <button type="button" onClick={cancel}>Cancel</button><button disabled={busy} className={deleting ? 'destructive' : 'primary'}>{busy ? 'Saving…' : row && !deleting ? 'Save changes' : title}</button>
        </footer></>}
    </form>
  </dialog>
}
