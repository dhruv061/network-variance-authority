import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
import assert from 'node:assert/strict'

const directory=await mkdtemp(join(tmpdir(),'nva-check-'))
const errors=[]
let browser, server
async function boot(){
  server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0',NETSPACE_DATA:directory},stdio:['ignore','pipe','inherit']})
  const [output]=await once(server.stdout,'data')
  return output.toString().trim().split(' ').at(-1)
}
async function stop(){
  const closed=once(server,'exit');server.kill();await closed
}
try {
  let url=await boot()
  browser=await chromium.launch({channel:'chrome'})
  const page=await browser.newPage({viewport:{width:1360,height:850}})
  page.setDefaultTimeout(4000)
  page.on('pageerror',error=>errors.push(error.message))
  const button=name=>page.getByRole('button',{name,exact:true})
  const dialog=page.getByRole('dialog')
  const input=name=>dialog.locator(`[name="${name}"]`)
  async function save(){await dialog.locator('footer button').last().click();await dialog.waitFor({state:'hidden'})}
  const shot=async name=>{await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:`.ai-agents/checks/${name}.png`,fullPage:name!=='mobile',animations:'disabled'})}
  const fits=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  await page.goto(url)
  await page.getByText('Add your first network').waitFor()
  assert.equal(await page.title(),'NVA — Network Variance Authority')
  assert.equal(await page.locator('.sidebar .brand small').textContent(),'Network Variance Authority')
  await page.locator('.sidebar .brand img').evaluate(image=>image.decode())
  assert.equal(await page.locator('link[rel=icon]').getAttribute('href'),'/nva.svg')
  await shot('first')
  await button('Collapse sidebar').click();await page.reload();await button('Expand sidebar').click()
  for (const section of ['VPN mappings','Cloud providers','Networks','Cloud providers','VPN mappings','Networks']) {
    await button(section).click()
    assert.equal(await page.locator('.overview').count(),1)
    assert.equal(await page.locator('.toolbar').count(),1)
    assert.equal(await page.locator('.diagram').count(),1)
  }
  await button('About Usable IPs').click();await page.locator('.explanation:popover-open').waitFor()
  await page.keyboard.press('Escape');await page.locator('.explanation:popover-open').waitFor({state:'hidden'})
  await button('VPN mappings').click();await page.locator('.actions .primary').click()
  await input('server').fill('vpn-test');await input('source').fill('10.77.0.9');await input('vm').fill('standalone');await save()
  await page.getByText('Standalone mapping').waitFor();await button('Networks').click()
  await button('Add network').click()
  await input('name').fill('production-east')
  await input('cidr').fill('8.8.8.0/24')
  await page.locator('.invalid').waitFor()
  await input('cidr').fill('10.20.0.0/24')
  assert.equal(await page.locator('input[type=date]').count(),0)
  await page.locator('.valid').getByText('251',{exact:true}).waitFor()
  await shot('valid');await save()
  const {revision,data}=await (await fetch(url+'/api/inventory')).json()
  const put=(body,version)=>fetch(url+'/api/inventory',{method:'PUT',headers:{'Content-Type':'application/json',Origin:url},body:JSON.stringify({data:body,revision:version})})
  assert.equal((await put(data,revision-1)).status,409)
  assert.equal((await put({...data,networks:[...data.networks,{...data.networks[0],id:'other'}]},revision)).status,400)
  for (const [cloud,name,cidr] of [['gcp','analytics-core','172.16.0.0/20'],['ovh','private-backend','192.168.1.0/26'],['hostinger','dev-tools','10.50.0.0/24']]) {
    await button('Add network').click();await input('cloud').selectOption(cloud);await input('name').fill(name)
    if(cloud==='gcp') {
      await input('cidr').fill('10.20.0.64/26');await page.locator('.invalid').getByText(/Overlap:/).waitFor();await shot('overlap')
      await dialog.locator('footer button.primary').click();await page.getByRole('alert').waitFor()
    }
    await input('cidr').fill(cidr);await save()
  }
  await page.reload();await page.locator('article').first().waitFor();await shot('networks');await fits()
  assert.equal(await page.locator('article').count(),4)
  await page.keyboard.press('/')
  assert.ok(await page.getByRole('searchbox').evaluate(input=>document.activeElement===input))
  await page.keyboard.type('0/24')
  assert.equal(await page.getByRole('searchbox').inputValue(),'0/24')
  await button('Clear filters').click()
  const azureShortcut=button('Filter by Microsoft Azure')
  await azureShortcut.click()
  assert.equal(await page.getByLabel('Filter by cloud').inputValue(),'azure')
  assert.equal(await page.locator('article').count(),1)
  await azureShortcut.click()
  assert.equal(await page.locator('article').count(),4)
  await page.getByLabel('Filter by cloud').selectOption('azure');assert.equal(await page.locator('article').count(),1)
  await button('Clear filters').click()
  await page.locator('article').filter({hasText:'production-east'}).click()
  await dialog.getByText('10.20.0.0 – 10.20.0.255').waitFor();await dialog.getByText('10.20.0.4 – 10.20.0.254').waitFor();await shot('details');await page.keyboard.press('Escape')
  await button('Switch to dark mode').click();await page.reload();await button('Switch to light mode').waitFor();await shot('dark')
  await button('Cloud providers').click()
  const azureSwitch=page.getByRole('switch',{name:'Show Microsoft Azure in Add network'})
  await azureSwitch.click();await page.locator('[role=switch][aria-checked=false]').waitFor();await shot('providers')
  await page.getByLabel('Filter by visibility').selectOption('off')
  assert.equal(await page.locator('article').count(),1)
  await page.getByLabel('Filter by visibility').selectOption('enabled')
  assert.equal(await azureSwitch.count(),0)
  await button('Clear filters').click()
  await button('List view').click();await fits();await shot('providers-list');await button('Grid view').click()
  await page.reload();await button('Add network').click()
  assert.equal(await input('cloud').locator('option[value=azure]').count(),0)
  assert.equal(await input('cloud').locator('option[value=aws],option[value=oracle]').count(),2)
  await button('Cancel').click();await button('Edit production-east').click();assert.equal(await input('cloud').inputValue(),'azure');await button('Cancel').click()
  await button('Cloud providers').click();await azureSwitch.click();await page.locator('[role=switch][aria-checked=false]').waitFor({state:'hidden'})
  await button('Networks').click();await button('Switch to light mode').click()
  await page.getByRole('searchbox').fill('172.16');assert.equal(await page.locator('article').count(),1)
  await button('Clear filters').click();await button('List view').click();await fits();await shot('networks-list')
  await page.locator('.list-head').getByText('Subnet CIDR').waitFor()
  await button('View production-east').click();await button('Close details').click();await button('Grid view').click()
  await button('VPN mappings').click();await page.locator('.actions .primary').click()
  await input('server').fill('pritunl-east');await input('source').fill('10.77.0.2');await input('vm').fill('web-01');await input('network').selectOption(data.networks[0].id);await input('dest').fill('10.20.0.1')
  await dialog.locator('footer button.primary').click();await page.getByRole('alert').getByText(/unreserved/).or(page.getByText(/needs an unreserved/)).first().waitFor()
  await input('dest').fill('10.20.0.4');await save();await page.getByText('10.77.0.2').waitFor()
  await button('Cloud providers').click();await button('Add cloud').click();await input('name').fill('Home lab')
  await input('first').fill('3');await dialog.locator('[type=file]').setInputFiles({name:'logo.png',mimeType:'image/png',buffer:await dialog.locator('.logo').screenshot()})
  await dialog.locator('img').waitFor();await save()
  await button('Networks').click();await button('Add network').click();await input('cloud').selectOption({label:'Home lab'});await input('name').fill('custom-lab');await input('cidr').fill('10.90.0.0/24');await dialog.getByText('252',{exact:true}).waitFor();await save()
  await button('Edit custom-lab').click();await input('name').fill('custom-lab-edited');await save();await button('Edit custom-lab-edited').click();await button('Delete').click();await save()
  await stop();url=await boot();await page.goto(url);await button('VPN mappings').click();await page.getByText('web-01',{exact:true}).first().waitFor();await shot('vpn')
  await button('List view').click();await fits();await shot('vpn-list')
  await azureShortcut.click();assert.equal(await page.locator('article').count(),1)
  await button('Clear filters').click();await button('Grid view').click()
  await button('Networks').click()
  for(const width of [1024,768,390,320]){await page.setViewportSize({width,height:840});await fits()}
  await page.setViewportSize({width:390,height:844});await shot('mobile')
  await button('Open sidebar').click();await azureShortcut.click();await dialog.waitFor({state:'hidden'})
  assert.equal(await page.locator('article').count(),1)
  await button('Clear filters').click();await button('List view').click();await fits();await shot('mobile-list');await button('Grid view').click()
  await button('Open sidebar').click();await button('VPN mappings').click();await button('Open sidebar').click();await button('Networks').click()
  assert.equal(await page.locator('.overview').count(),1)
  await button('View production-east').press('Enter');await dialog.getByText('Subnet CIDR').waitFor();await button('Close details').click()
  await button('Add network').click();await input('name').fill('mobile-test');await input('cidr').fill('10.60.0.0/24');await dialog.locator('.valid').waitFor();await fits();await save()
  await button('Edit mobile-test').waitFor()
  const download=page.waitForEvent('download');await button('Export inventory').click();assert.equal((await download).suggestedFilename(),'nva-inventory.json')
  assert.deepEqual(errors,[])
  console.log('PASS: live validation, API rejection, provider logo, reservations, filters, CRUD, VPN, restart, export and mobile layouts')
} finally {
  if (browser) await browser.close()
  if (server && server.exitCode===null && !server.killed) await stop()
  await rm(directory,{recursive:true,force:true})
}
