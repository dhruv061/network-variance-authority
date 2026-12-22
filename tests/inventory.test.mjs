import test from 'node:test'
import assert from 'node:assert/strict'
import {address,capacity,change,empty,ipv4,range,normalizeInventory} from '../src/inventory.mjs'

const azure = {id:'one', name:'east', cloud:'azure', cidr:'10.20.0.0/24'}
const inventory = change(empty,'networks',azure)
const mapping = {id:'first',network:'one',server:'Pritunl',vm:'db-01',tunnels:[{ip:'172.30.0.2',port:'5432',desc:'Postgres'}],dest:'10.20.0.4'}

test('Strict IPv4 and CIDR parsing with actionable alignment errors',()=>{
  for (const value of ['10.2.3.256','010.2.3.4','::1','10..2.3','1.2.3','1.2.3.-1']) assert.equal(ipv4(value),null)
  for (const value of ['10.0.0.0','10.0.0.0/33','10.0.0.0/08','10.0.0.0/24/1']) assert.throws(()=>range(value))
  assert.throws(()=>range('10.3.66.5/20'),/10.3.64.0\/20/)
})
test('Entire subnet must be in one RFC 1918 private block',()=>{
  for (const cidr of ['10.0.0.0/8','172.16.0.0/12','192.168.0.0/16','172.31.255.0/24']) assert.doesNotThrow(()=>range(cidr))
  for (const cidr of ['10.0.0.0/7','172.32.0.0/12','172.15.0.0/16','192.168.0.0/15','100.64.0.0/10','127.0.0.0/8','8.8.8.8/32']) assert.throws(()=>range(cidr),/RFC 1918/)
})
test('Reservations reflect correct endpoints and minimum subnet sizes',()=>{
  for (const [cloud,usable,low,high] of [[empty.clouds[0],251,4,254],[empty.clouds[1],252,2,253],[empty.clouds[2],254,1,254]]) {
    const block=capacity(azure,cloud)
    assert.equal(block.usable,usable);assert.equal(address(block.low),`10.20.0.${low}`);assert.equal(address(block.high),`10.20.0.${high}`)
  }
  for(const cloud of empty.clouds.slice(0,2)) assert.throws(()=>capacity({cidr:'10.0.0.0/30'},cloud),/29/)
  assert.throws(()=>capacity({cidr:'10.0.0.0/31'},empty.clouds[3]),/no usable/)
  assert.equal(capacity(azure,{first:6,last:8}).usable,242)
})
test('Cross-cloud exact duplicate, containment, supernet, adjacent and self edit',()=>{
  for (const cidr of [azure.cidr,'10.20.0.128/25','10.20.0.0/16']) assert.throws(()=>change(inventory,'networks',{...azure,id:'two',cloud:'gcp',cidr}),/Overlap/)
  assert.doesNotThrow(()=>change(inventory,'networks',{...azure,id:'two',cidr:'10.20.1.0/24'}))
  assert.doesNotThrow(()=>change(inventory,'networks',{...azure,name:'updated'}))
})
test('Private unique WireGuard assignments, optional VM IP and reserved endpoints',()=>{
  const mapped=change(inventory,'mappings',mapping)
  assert.doesNotThrow(()=>change(inventory,'mappings',{...mapping,dest:''}))
  assert.throws(()=>change(mapped,'mappings',{...mapping,id:'second',dest:''}),/already assigned/)
  assert.throws(()=>change(inventory,'mappings',{...mapping,tunnels:[{ip:'1.1.1.1',port:'',desc:''}]}),/private/)
  assert.doesNotThrow(()=>change(inventory,'mappings',{...mapping,tunnels:[{ip:'172.30.0.2',port:'22, 443, 8000-8010',desc:'Multi'},{ip:'172.30.0.3',port:'22',desc:'SSH'}]}))
  for (const badPort of ['70000','443,','9000-8000']) assert.throws(()=>change(inventory,'mappings',{...mapping,tunnels:[{ip:'172.30.0.2',port:badPort,desc:''}]}),/Port/)
  for(const dest of ['10.20.0.3','10.20.0.255','10.21.0.4']) assert.throws(()=>change(inventory,'mappings',{...mapping,dest}),/unreserved/)
  assert.throws(()=>change(mapped,'networks',azure,true),/mapping/)
  assert.throws(()=>change(mapped,'networks',{...azure,cidr:'10.0.0.0/24'}),/unreserved/)
  assert.throws(()=>change(mapped,'clouds',empty.clouds[0],true),/linked/)
})
test('Provider validation',()=>{
  assert.throws(()=>change(empty,'clouds',{...empty.clouds[0],first:1}),/fixed/)
  assert.throws(()=>change(empty,'clouds',{...empty.clouds[2],first:-1}),/counts/)
  assert.throws(()=>change(empty,'clouds',{...empty.clouds[2],id:'new'}),/already/)
  assert.throws(()=>change(empty,'clouds',{...empty.clouds[2],enabled:'off'}),/on or off/)
})
test('Legacy inventories gain presets without overwriting custom clouds or keeping dates',()=>{
  const custom = {id:'myaws',name:'AWS',first:7,last:1,logo:'',enabled:false}
  const legacyMapping = {id:'first',network:'one',server:'Pritunl',vm:'db-01',source:'172.30.0.2',dest:'10.20.0.4'}
  const result=normalizeInventory({clouds:[...empty.clouds.slice(0,4),custom],networks:[{...azure,date:'2026-01-01'}],mappings:[{...legacyMapping,date:'2026-01-01'}]})
  assert.deepEqual(result.clouds.filter(item=>item.name==='AWS'),[custom])
  assert.deepEqual(result.networks,[azure])
  assert.deepEqual(result.mappings,[{id:'first',network:'one',server:'Pritunl',vm:'db-01',tunnels:[{ip:'172.30.0.2',port:'',desc:''}],dest:'10.20.0.4'}])
  assert.deepEqual(normalizeInventory(result),result)
  assert.ok(result.clouds.some(item=>item.id==='oracle' && item.enabled))
})
test('New assignments reject disabled clouds without breaking existing records',()=>{
  const disabled=change(inventory,'clouds',{...inventory.clouds[0],enabled:false})
  assert.doesNotThrow(()=>change(disabled,'networks',{...azure,name:'renamed'}))
  assert.throws(()=>change(disabled,'networks',{...azure,id:'other',cidr:'10.0.0.0/24'}),/Enable/)
})
test('AWS and Oracle standard address reservations',()=>{
  const aws=empty.clouds.find(item=>item.id==='aws')
  assert.equal(capacity(azure,aws).usable,251)
  assert.throws(()=>capacity({...azure,cidr:'10.0.0.0/29'},aws),/28/)
  assert.equal(capacity(azure,empty.clouds.find(item=>item.id==='oracle')).usable,253)
})
test('Standalone VPN mappings work without any network',()=>{
  assert.doesNotThrow(()=>change(empty,'mappings',{...mapping,network:''}))
  assert.throws(()=>change(empty,'mappings',{...mapping,network:'',dest:'8.8.8.8'}),/private/)
})
test('Hostinger VPS allows public /32 IPs and linked VPN mappings',()=>{
  const hostinger = {id:'vps-1', name:'hostinger-vps', cloud:'hostinger', cidr:'189.72.186.248/32'}
  const withVps = change(empty,'networks',hostinger)
  const block = capacity(hostinger, empty.clouds[3])
  assert.equal(block.usable, 1); assert.equal(block.reserved, 0)
  assert.equal(address(block.low), '189.72.186.248')
  assert.doesNotThrow(()=>change(withVps,'mappings',{...mapping,network:'vps-1',dest:'189.72.186.248'}))
  assert.throws(()=>change(empty,'networks',{...hostinger,cloud:'ovh'}),/RFC 1918/)
})
