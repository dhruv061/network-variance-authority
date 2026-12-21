import {capacity, range} from './inventory.mjs'

export const commands = {
  azure:'az network vnet list --only-show-errors --output json',
  gcp:'gcloud compute networks subnets list --quiet --format=json',
  aws:'aws ec2 describe-subnets --no-cli-pager --output json',
  oracle:'oci network subnet list --compartment-id $NVA_OCI_COMPARTMENT_ID --all --output json',
  ovh:'openstack subnet list --ip-version 4 -f json',
  digitalocean:'doctl vpcs list --output json',
  hetzner:'hcloud network list -o json',
  vultr:'vultr-cli vpc list --per-page 500 --output json',
  linode:'linode-cli vpcs list --all-columns --json',
  alibaba:'aliyun vpc DescribeVSwitches --PageSize 50 --PageNumber 1',
  ibm:'ibmcloud is subnets --output JSON'
}

function list(value) {
  if (!Array.isArray(value)) throw Error('Expected a network list.')
  return value
}

function subnet(name,cidr,parent='',estimate=false) {
  if (typeof cidr!=='string' || !cidr || cidr.length>64) throw Error('Missing CIDR.')
  const label = [parent,name].filter(value=>typeof value==='string' && value.trim()).join(' / ') || cidr
  return {name:label.slice(0,90).trim(),cidr:cidr.trim(),estimate}
}

function awsRows(body) {
  const name = item=>item?.Tags?.find(tag=>tag.Key==='Name')?.Value
  const subnets = list(body.Subnets).filter(item=>!item.Ipv6Native)
  const parents = new Map(list(body.Vpcs ?? []).map(vpc=>[vpc.VpcId,vpc]))
  const occupied = new Set(subnets.map(item=>item.VpcId))
  const rows = subnets.map(item=>subnet(name(item) || item.SubnetId,item.CidrBlock,name(parents.get(item.VpcId)) || item.VpcId))
  for (const [id,vpc] of parents) {
    if (occupied.has(id)) continue
    const blocks = vpc.CidrBlockAssociationSet?.filter(block=>block.CidrBlockState.State==='associated').map(block=>block.CidrBlock) ?? [vpc.CidrBlock]
    for (const cidr of blocks) rows.push(subnet(name(vpc) || id,cidr,'',true))
  }
  return rows
}

export function parseCloud(id,body) {
  let rows
  switch (id) {
    case 'azure':
      rows = list(body).flatMap(network=>{
        const subnets = list(network.subnets)
        if (!subnets.length) return list(network.addressSpace.addressPrefixes).map(cidr=>subnet(network.name,cidr,'',true))
        return subnets.flatMap(item=>list(item.addressPrefixes?.length ? item.addressPrefixes : [item.addressPrefix]).map(cidr=>subnet(item.name,cidr,network.name)))
      })
      break
    case 'gcp': rows = list(body).filter(item=>item.stackType!=='IPV6_ONLY').map(item=>subnet(item.name,item.ipCidrRange,item.network?.split('/').pop())); break
    case 'aws': rows = awsRows(body); break
    case 'oracle': rows = list(body.data).map(item=>subnet(item['display-name'] || item.id,item['cidr-block'])); break
    case 'ovh': rows = list(body).map(item=>subnet(item.Name || item.ID,item.Subnet)); break
    case 'digitalocean': rows = list(body).map(item=>subnet(item.name,item.ip_range)); break
    case 'hetzner': rows = list(body).flatMap(network=>list(network.subnets).length ? network.subnets.map(item=>subnet(item.network_zone,item.ip_range,network.name)) : [subnet(network.name,network.ip_range,'',true)]); break
    case 'vultr': rows = list(body.vpcs).map(item=>{
      if (!item.v4_subnet || item.v4_subnet_mask==null) throw Error('Missing VPC range.')
      return subnet(item.description || item.id,`${item.v4_subnet}/${item.v4_subnet_mask}`)
    }); break
    case 'linode': rows = list(body).flatMap(network=>list(network.subnets).map(item=>subnet(item.label,item.ipv4,network.label))); break
    case 'alibaba': rows = list(body.VSwitches.VSwitch).map(item=>subnet(item.VSwitchName || item.VSwitchId,item.CidrBlock,item.VpcId)); break
    case 'ibm': rows = list(body.subnets ?? body).map(item=>subnet(item.name,item.ipv4_cidr_block,item.vpc?.name)); break
    default: throw Error('No automatic connector for this provider.')
  }
  return rows.filter(row=>!row.cidr.includes(':'))
}

export function review(rows,cloud,networks,excluded) {
  const blocks = networks.map(network=>({...range(network.cidr),...network}))
  const results = []
  const order = rows.map((row,index)=>({row,index,selected:excluded ? !excluded.has(index) : !row.estimate}))
  order.sort((left,right)=>Number(right.selected)-Number(left.selected))
  for (const {row,index,selected} of order) {
    try {
      const block = capacity(row,cloud)
      const conflict = blocks.find(other=>other.start<=block.end && block.start<=other.end)
      if (conflict) throw Error(`Overlaps ${conflict.name} (${conflict.cidr})`)
      if (selected) blocks.push({...block,...row})
      results[index] = {...row,selected,usable:block.usable}
    } catch (error) { results[index] = {...row,problem:error.message,selected:false} }
  }
  return results
}
