export const defaults = [
  ['azure', 'Microsoft Azure', 4, 1], ['gcp', 'Google Cloud', 2, 2],
  ['ovh', 'OVHcloud', 1, 1], ['hostinger', 'Hostinger VPS', 1, 1],
  ['aws', 'AWS', 4, 1], ['oracle', 'Oracle Cloud', 2, 1],
  ['digitalocean', 'DigitalOcean', 1, 1], ['hetzner', 'Hetzner Cloud', 1, 1],
  ['vultr', 'Vultr', 1, 1], ['linode', 'Akamai Linode', 1, 1],
  ['alibaba', 'Alibaba Cloud', 1, 1], ['ibm', 'IBM Cloud', 1, 1]
].map(([id, name, first, last]) => ({ id, name, first, last, logo: '', enabled: true }))

export const empty = { clouds: defaults, networks: [], mappings: [] }
export const fixed = id => ['azure','gcp','aws','oracle'].includes(id)
export function normalizeInventory(data) {
  const clouds = data.clouds.map(cloud=>({enabled:true,...cloud}))
  const names = new Set(clouds.map(item=>item.name.trim().toLowerCase()))
  const aliases = {aws:['amazon web services'],oracle:['oracle','oci','oracle cloud infrastructure'],linode:['linode'],hetzner:['hetzner']}
  for (const preset of defaults) {
    const matches = [preset.name.toLowerCase(),...(aliases[preset.id] || [])]
    if (!clouds.some(item=>item.id===preset.id) && !matches.some(name=>names.has(name))) clouds.push(preset)
  }
  const withoutDate = ({date,...record})=>record
  const normalizeMapping = record => {
    const {date, source, ...rest} = record
    const tunnels = Array.isArray(rest.tunnels)
      ? rest.tunnels.map(t => ({ip: String(t.ip || ''), port: String(t.port ?? ''), desc: String(t.desc || '')}))
      : typeof source === 'string' ? [{ip: source, port: '', desc: ''}] : []
    return {...rest, tunnels}
  }
  return {clouds,networks:data.networks.map(withoutDate),mappings:data.mappings.map(normalizeMapping)}
}
export const number = value => value.toLocaleString('en-US')
export const address = value => [24,16,8,0].map(shift => (value >>> shift) & 255).join('.')
export function ipv4(text) {
  const parts = text.split('.')
  if (parts.length !== 4 || parts.some(part => !/^(0|[1-9]\d{0,2})$/.test(part) || Number(part) > 255)) return null
  return parts.reduce((total, part) => total * 256 + Number(part), 0)
}

const privateBlocks = [['10.0.0.0', 8], ['172.16.0.0', 12], ['192.168.0.0', 16]]
const isPrivate = (start, end = start) => privateBlocks.some(([base, bits]) => start >= ipv4(base) && end < ipv4(base) + 2 ** (32 - bits))

export function range(cidr, allowPublic = false) {
  const [ip, prefix, ...tail] = cidr.split('/')
  const start = ipv4(ip)
  if (start === null || tail.length || !/^(0|[1-9]|[12]\d|3[0-2])$/.test(prefix)) throw Error('Enter an IPv4 block such as 10.20.0.0/24.')
  const total = 2 ** (32 - Number(prefix))
  if (start % total) throw Error(`Host bits are set. Use ${address(start - start % total)}/${prefix}.`)
  const end = start + total - 1
  if (!allowPublic && !isPrivate(start, end)) throw Error('The entire range must be within 10/8, 172.16/12 or 192.168/16 (RFC 1918).')
  return {start, end, total, prefix: Number(prefix)}
}

export function capacity(network, cloud) {
  if (!cloud) throw Error('Select a cloud provider.')
  const isHostinger = cloud.id === 'hostinger'
  const block = range(network.cidr, isHostinger)
  if (['azure','gcp'].includes(cloud.id) && block.prefix > 29) throw Error(`${cloud.name} needs a /29 or larger subnet.`)
  if (cloud.id==='aws' && (block.prefix < 16 || block.prefix > 28)) throw Error('AWS subnets need a prefix from /16 to /28.')
  if (isHostinger && block.prefix === 32) return {...block, reserved: 0, usable: 1, low: block.start, high: block.start}
  const reserved = cloud.first + cloud.last
  if (block.total <= reserved) throw Error('Reservations leave no usable IPs. Choose a larger network.')
  return {...block, reserved, usable: block.total - reserved, low: block.start + cloud.first, high: block.end - cloud.last}
}

function requireText(value, label) {
  if (typeof value !== 'string' || !value.trim() || value.trim() !== value || value.length > 90) throw Error(`Enter ${label} (1–90 characters).`)
}
const validPort = value => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 65535
const validPorts = text => text.split(',').every(part => {
  const item = part.trim()
  if (!item) return false
  const [start, end, ...rest] = item.split('-').map(s => s.trim())
  if (rest.length) return false
  return end === undefined ? validPort(start) : validPort(start) && validPort(end) && Number(start) <= Number(end)
})

export function validate(data,previous) {
  const ids = new Set()
  for (const group of [data.clouds, data.networks, data.mappings]) {
    if (!Array.isArray(group)) throw Error('Missing inventory records.')
    for (const row of group) {
      if (typeof row.id !== 'string' || !/^[a-zA-Z0-9-]{1,64}$/.test(row.id) || ids.has(row.id)) throw Error('Invalid or duplicate record ID.')
      ids.add(row.id)
    }
  }
  const clouds = new Map()
  const names = new Set()
  for (const cloud of data.clouds) {
    if (cloud.enabled !== undefined && typeof cloud.enabled !== 'boolean') throw Error('Choose on or off for this provider.')
    requireText(cloud.name, 'a provider name')
    if (names.has(cloud.name.toLowerCase())) throw Error('This provider name is already in use.')
    names.add(cloud.name.toLowerCase())
    if (![cloud.first,cloud.last].every(count => Number.isInteger(count) && count >= 0 && count <= 16777215)) throw Error('Reservation counts must be non-negative whole numbers.')
    const preset = defaults.find(item => item.id === cloud.id)
    if (fixed(cloud.id) && (cloud.first !== preset.first || cloud.last !== preset.last)) throw Error('This cloud has fixed reservations.')
    if (typeof cloud.logo !== 'string' || (cloud.logo && (!/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(cloud.logo) || cloud.logo.length > 280000))) throw Error('Choose a PNG, JPEG or WebP logo under 200 KB.')
    clouds.set(cloud.id,cloud)
  }
  const blocks = new Map()
  const existing = new Map(previous?.networks.map(item=>[item.id,item.cloud]))
  for (const network of data.networks) {
    requireText(network.name, 'a network name')
    const cloud = clouds.get(network.cloud)
    if (!cloud) throw Error('Provider is still linked to a network. Reassign it first.')
    if (previous && cloud.enabled===false && existing.get(network.id)!==cloud.id) throw Error('Enable this provider before adding a network.')
    blocks.set(network.id, {...capacity(network,cloud), network})
  }
  const sorted = [...blocks.values()].sort((left,right) => left.start - right.start)
  for (let index = 1; index < sorted.length; index++) {
    const prior = sorted[index-1], current = sorted[index]
    if (prior.end >= current.start) throw Error(`Overlap: ${prior.network.name} (${prior.network.cidr}) and ${current.network.name} (${current.network.cidr}).`)
  }
  const sources = new Set(), destinations = new Set()
  for (const mapping of data.mappings) {
    requireText(mapping.server, 'a Pritunl server name')
    requireText(mapping.vm, 'a destination VM name')
    const tunnels = Array.isArray(mapping.tunnels) ? mapping.tunnels : typeof mapping.source === 'string' ? [{ip: mapping.source, port: '', desc: ''}] : []
    if (!tunnels.length) throw Error('Add at least one WireGuard private IP.')
    for (const tunnel of tunnels) {
      const source = ipv4(String(tunnel.ip || ''))
      if (source === null || !isPrivate(source)) throw Error('Use an RFC 1918 private IPv4 address for the WireGuard source.')
      if (sources.has(source)) throw Error('This WireGuard IP is already assigned to a VM.')
      sources.add(source)
      const port = String(tunnel.port ?? '').trim()
      if (port !== '' && !validPorts(port)) throw Error('Port must be 1–65535, a range (8000-8010), or comma-separated (22,443).')
    }
    const network = blocks.get(mapping.network)
    if (!network && mapping.network !== '') throw Error('A VPN mapping links to this network. Unlink it before removing the network.')
    if (mapping.dest === '') continue
    const dest = ipv4(mapping.dest)
    if (network && (dest === null || dest < network.low || dest > network.high)) throw Error(`${mapping.vm} needs an unreserved VM IP in ${address(network.low)} – ${address(network.high)}.`)
    if (dest === null || (!network && !isPrivate(dest))) throw Error('Enter a private IPv4 address for the VM or leave it blank.')
    if (destinations.has(dest)) throw Error('This VM address already has a mapping.')
    destinations.add(dest)
  }
  return blocks
}

export function change(data, group, record, remove = false) {
  const rows = data[group].filter(item => item.id !== record.id)
  if (!remove) rows.push(record)
  const updated = {...data, [group]: rows}
  validate(updated,data)
  return updated
}
