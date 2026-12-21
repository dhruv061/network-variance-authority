import {test} from 'node:test'
import assert from 'node:assert/strict'
import {commands,parseCloud,review} from '../src/clouds.mjs'
import {readCloud} from '../src/connector.mjs'
import {defaults} from '../src/inventory.mjs'
import {guides,manualGuide} from '../src/guides.mjs'

const cidr = '10.40.0.0/24'
const fixtures = {
  azure:[{name:'east',addressSpace:{addressPrefixes:['10.40.0.0/16']},subnets:[{name:'web',addressPrefixes:[cidr,'fd00::/64']}]}],
  gcp:[{name:'web',network:'projects/demo/global/networks/east',ipCidrRange:cidr}],
  aws:{Subnets:[{VpcId:'east',CidrBlock:cidr,Tags:[{Key:'Name',Value:'web'}]}]},
  oracle:{data:[{'display-name':'web','cidr-block':cidr}]},
  ovh:[{Name:'web',Subnet:cidr}],
  digitalocean:[{name:'web',ip_range:cidr}],
  hetzner:[{name:'east',subnets:[{network_zone:'web',ip_range:cidr}]}],
  vultr:{vpcs:[{description:'web',v4_subnet:'10.40.0.0',v4_subnet_mask:24}]},
  linode:[{label:'east',subnets:[{label:'web',ipv4:cidr}]}],
  alibaba:{VSwitches:{VSwitch:[{VSwitchName:'web',CidrBlock:cidr}]}},
  ibm:[{name:'web',ipv4_cidr_block:cidr}]
}

for (const {id} of defaults) test(`${id} guide and connector support`,()=>{
  for (const section of ['access','portal','cli']) {
    assert.ok(Array.isArray(guides[id][section]) && guides[id][section].length>=2, `${id}.${section} must be point-wise`)
    for (const point of guides[id][section]) assert.ok(typeof point==='string' && point.trim().length>0)
  }
  if (id==='hostinger') return assert.equal(commands[id],undefined)
  assert.ok(commands[id])
  const rows = parseCloud(id,fixtures[id])
  assert.equal(rows.length,1)
  assert.match(rows[0].name,/web$/)
  assert.equal(rows[0].cidr,cidr)
})

test('manual guide is formatted point-wise',()=>{
  for (const section of ['access','portal','cli']) {
    assert.ok(Array.isArray(manualGuide[section]) && manualGuide[section].length>=2)
    for (const point of manualGuide[section]) assert.ok(typeof point==='string' && point.trim().length>0)
  }
})

test('parent address space requires explicit review; existing, overlapping and public ranges cannot be imported',()=>{
  const rows = parseCloud('azure',[{name:'empty-vnet',subnets:[],addressSpace:{addressPrefixes:[cidr]}}])
  assert.equal(rows[0].estimate,true)
  rows.push({name:'small',cidr:'10.40.0.0/25'},{name:'used',cidr:'10.41.0.0/24'},{name:'public',cidr:'8.8.8.0/24'},{name:'tiny',cidr:'10.42.0.0/30'})
  const existing = [{name:'east',cidr:'10.41.0.0/25'}]
  const reviewRows = review(rows,defaults[0],existing,new Set([0]))
  assert.deepEqual(reviewRows.map(row=>row.selected),[false,true,false,false,false])
  assert.match(reviewRows[0].problem,/small/)
  assert.equal(reviewRows[1].usable,123)
  assert.match(reviewRows[2].problem,/east/)
  assert.match(reviewRows[3].problem,/RFC 1918/)
  assert.match(review(rows,defaults[0],existing,new Set())[1].problem,/empty-vnet/)
  assert.throws(()=>parseCloud('azure','not a network'))
  assert.throws(()=>parseCloud('aws',{wrong:true}))
})

test('failed sign-in or permission checks stop before listing, and never expose CLI output',async()=>{
  for (const id of ['azure','gcp','aws']) {
    let calls=0
    await assert.rejects(readCloud(id,undefined,async()=>{calls++;throw Error('private diagnostic')}),/^Error: Could not verify network read access\. Check your CLI sign-in, scope and permissions in Docs\.$/)
    assert.equal(calls,1)
  }
  await assert.rejects(readCloud('constructor',undefined,()=>assert.fail()),/No automatic connector/)
  await assert.rejects(readCloud('azure',undefined,async()=>'{bad json'),/Could not verify/)
  await assert.rejects(readCloud('azure',undefined,async()=>{throw {code:'ENOENT'}}),/not installed/)
  await assert.rejects(readCloud('gcp',undefined,async (program,args)=>{
    if (args[0]==='auth') return '[{"status":"ACTIVE"}]'
    throw Error('Permission denied')
  }),/Could not verify/)
})

test('AWS dry run and Azure sign-in precede a successful authorized read',async()=>{
  const calls=[]
  const rows=await readCloud('aws',undefined,async (program,args)=>{
    calls.push([program,...args])
    if (args.includes('--dry-run')) throw {dryRun:true}
    if (args.includes('describe-vpcs')) return JSON.stringify({Vpcs:[{VpcId:'east',Tags:[{Key:'Name',Value:'production'}]},{VpcId:'empty',CidrBlock:'10.60.0.0/16'}]})
    return JSON.stringify(fixtures.aws)
  })
  assert.equal(calls.length,4)
  assert.ok(calls[0].includes('--dry-run') && calls[1].includes('--dry-run'))
  assert.deepEqual(rows,[{name:'production / web',cidr,estimate:false},{name:'empty',cidr:'10.60.0.0/16',estimate:true}])
  const azure = await readCloud('azure',undefined,async (program,args)=>args[0]==='account'?'':'[]')
  assert.deepEqual(azure,[])
})

test('provider pagination continues before returning preview',async()=>{
  const rows = await readCloud('alibaba',undefined,async (program,args)=>JSON.stringify({TotalCount:2,VSwitches:{VSwitch:[{VSwitchName:args.at(-1),CidrBlock:cidr}]}}))
  assert.deepEqual(rows.map(row=>row.name),['1','2'])
  const vpcs = await readCloud('vultr',undefined,async (program,args)=>JSON.stringify({...fixtures.vultr,meta:{links:{next:args.includes('--cursor')?'':'next'}}}))
  assert.equal(vpcs.length,2)
})
