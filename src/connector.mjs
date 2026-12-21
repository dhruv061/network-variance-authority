import {execFile} from 'node:child_process'
import {commands,parseCloud} from './clouds.mjs'

function execute(program,args,signal) {
  const env = {...process.env,AWS_PAGER:'',AWS_CLI_AUTO_PROMPT:'off',CLOUDSDK_CORE_DISABLE_PROMPTS:'1',AZURE_EXTENSION_USE_DYNAMIC_INSTALL:'no',NO_COLOR:'1'}
  return new Promise((resolve,reject)=>{
    const child = execFile(program,args,{env,signal,timeout:20000,maxBuffer:5000000},(error,stdout,stderr)=>{
      if (!error) return resolve(stdout)
      reject({code:error.code,killed:error.killed,dryRun:/\(DryRunOperation\)/.test(stderr)})
    })
    child.stdin?.end()
  })
}

export async function readCloud(id,signal,run=execute) {
  if (!Object.hasOwn(commands,id)) throw Error('No automatic connector for this provider.')
  const [program,...args] = commands[id].split(' ')
  if (id==='oracle') {
    const compartment = process.env.NVA_OCI_COMPARTMENT_ID
    if (!/^ocid1\.(compartment|tenancy)\.[\w.-]+$/.test(compartment || '')) throw Error('Set NVA_OCI_COMPARTMENT_ID before starting NVA.')
    args[args.indexOf('$NVA_OCI_COMPARTMENT_ID')] = compartment
  }
  try {
    if (id==='aws') {
      const vpcArgs = ['ec2','describe-vpcs','--no-cli-pager','--output','json']
      for (const query of [args,vpcArgs]) {
        try { await run(program,[...query,'--dry-run'],signal) }
        catch (error) { if (!error.dryRun) throw error }
      }
      const {Vpcs} = JSON.parse(await run(program,vpcArgs,signal))
      if (!Array.isArray(Vpcs)) throw Error()
      return parseCloud(id,{Vpcs,Subnets:JSON.parse(await run(program,args,signal)).Subnets})
    }
    if (id==='azure') await run(program,['account','show','--only-show-errors','--output','none'],signal)
    if (id==='gcp') {
      const active = JSON.parse(await run(program,['auth','list','--filter=status:ACTIVE','--quiet','--format=json'],signal))
      if (!active.length) throw Error()
    }
    const rows = []
    for (let page=1; page<=100; page++) {
      const body = JSON.parse(await run(program,args,signal))
      rows.push(...parseCloud(id,body))
      if (id==='alibaba' && rows.length<body.TotalCount) args[args.length-1] = String(page+1)
      else if (id==='vultr' && body.meta?.links?.next) {
        const cursor = body.meta.links.next
        if (!/^[a-zA-Z0-9_+=/-]{1,1024}$/.test(cursor)) throw Error()
        args.splice(6,2,'--cursor',cursor)
      } else return rows
    }
    throw Error()
  } catch (error) {
    if (error.code==='ENOENT') throw Error(`${program} is not installed on the NVA server. Open Docs to connect your account.`)
    if (error.killed) throw Error('The cloud request timed out. Check your connection and try again.')
    if (error.code==='ERR_CHILD_PROCESS_STDIO_MAXBUFFER') throw Error('The result exceeds 5 MB. Select a smaller cloud scope and retry.')
    throw Error('Could not verify network read access. Check your CLI sign-in, scope and permissions in Docs.')
  }
}
