import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdir, mkdtemp, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {chromium} from 'playwright'
import {defaults, validate} from '../src/inventory.mjs'

const clouds = defaults.map(cloud => ({...cloud, enabled: !['ibm','alibaba'].includes(cloud.id)}))
const networks = [
  ['gcp', 'analytics', '172.16.8.0/22'],
  ['azure', 'app-east', '10.20.0.0/24'],
  ['aws', 'app-west', '10.30.0.0/23'],
  ['oracle', 'database', '10.40.0.0/26'],
  ['digitalocean', 'edge-cache', '192.168.8.0/27'],
  ['hetzner', 'monitoring', '10.50.0.0/25'],
  ['ovh', 'private-backend', '172.20.4.0/24'],
  ['hostinger', 'sandbox', '192.168.12.0/26'],
  ['vultr', 'staging', '10.60.0.0/24']
].map(([cloud, name, cidr]) => ({id:name, cloud, name, cidr}))
const mappings = [
  ['east', 'api-01', 'app-east', '10.20.0.10'],
  ['west', 'api-02', 'app-west', '10.30.0.10'],
  ['west', 'cache-01', 'edge-cache', '192.168.8.9'],
  ['east', 'db-01', 'database', '10.40.0.15'],
  ['lab', 'dev-01', 'sandbox', '192.168.12.11'],
  ['east', 'metrics-01', 'monitoring', '10.50.0.8'],
  ['lab', 'runner-01', '', ''],
  ['west', 'worker-01', 'analytics', '172.16.8.24'],
  ['east', 'worker-02', 'private-backend', '172.20.4.18']
].map(([site, vm, network, dest], index) => ({
  id:vm, server:`pritunl-${site}`, source:`10.77.0.${index + 2}`, vm, network, dest
}))
const data = {clouds, networks, mappings}
validate(data)

const directory = await mkdtemp(join(tmpdir(),'nva-docs-'))
const server = spawn(process.execPath, ['server.mjs'], {
  env:{PATH:directory, PORT:'0', NETSPACE_DATA:directory}, stdio:['ignore','pipe','inherit']
})
let browser
try {
  const [output] = await once(server.stdout, 'data')
  const url = output.toString().trim().split(' ').at(-1)
  assert.match(url, /^http:\/\/127\.0\.0\.1:\d+$/)
  const endpoint = `${url}/api/inventory`
  const initial = await (await fetch(endpoint)).json()
  assert.equal(initial.revision, 0)
  assert.equal(initial.data.networks.length + initial.data.mappings.length, 0)
  const response = await fetch(endpoint, {
    method:'PUT', headers:{Origin:url, 'Content-Type':'application/json'},
    body:JSON.stringify({revision:0, data})
  })
  assert.equal(response.status, 200)
  assert.deepEqual((await (await fetch(endpoint)).json()).data, data)

  await mkdir('docs/images', {recursive:true})
  browser = await chromium.launch({channel:'chrome'})
  const page = await browser.newPage({reducedMotion:'reduce', viewport:{width:1440,height:860}})
  const button = name => page.getByRole('button', {name, exact:true})
  const dialog = page.getByRole('dialog')
  async function capture(name, target = page) {
    await page.mouse.move(0,0)
    await page.evaluate(() => document.fonts.ready)
    const options = {path:`docs/images/${name}.png`, animations:'disabled', caret:'hide'}
    if (target === page) {
      const height = await page.locator('main').evaluate(main => Math.ceil(main.getBoundingClientRect().height))
      await page.setViewportSize({width:1440, height})
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true)
      await page.screenshot({...options, fullPage:true})
    } else {
      await target.screenshot(options)
    }
  }
  await page.goto(url)
  await button('View app-east').waitFor()
  for (const [section, file, rows] of [['Networks','networks',networks], ['VPN mappings','vpn',mappings], ['Cloud providers','providers',clouds]]) {
    await button(section).click()
    assert.equal(await page.locator('article').count(), rows.length)
    await capture(file)
    if (section==='Networks') {
      await button('List view').click()
      await capture('networks-list')
      await button('Grid view').click()
    }
    await button('Switch to dark mode').click()
    await capture(`${file}-dark`)
    await button('Switch to light mode').click()
  }
  await button('Docs').click()
  await button('2. Using CLI').click()
  await capture('docs')
  await button('Switch to dark mode').click()
  await capture('docs-dark')
  await button('Switch to light mode').click()
  await page.route('**/api/clouds/fetch',route=>route.fulfill({json:{rows:[
    {name:'production / app-north',cidr:'10.80.0.0/24'},
    {name:'production / app-east',cidr:'10.20.0.0/24'},
    {name:'production / data-north',cidr:'10.81.0.0/26'}
  ]}}))
  await button('Fetch networks').click()
  await dialog.locator('.connection.valid').waitFor()
  await capture('import',dialog)
  await button('Close import').click()
  await button('Networks').click()
  await button('View app-east').click()
  await capture('details', dialog)
  await button('Close details').click()
  await button('Add network').click()
  await dialog.locator('[name=cloud]').selectOption('aws')
  await dialog.locator('[name=name]').fill('batch-jobs')
  const cidr = dialog.locator('[name=cidr]')
  await cidr.fill('10.20.0.128/25')
  await dialog.getByText(/Overlap:.*app-east/).waitFor()
  await capture('overlap', dialog)
  await cidr.fill('10.20.1.0/25')
  await dialog.getByText('All checks passed').waitFor()
  await capture('valid', dialog)
  console.log('Captured NVA pages and dialogs using disposable demo data.')
} finally {
  if (browser) await browser.close()
  if (server.exitCode === null && server.signalCode === null) {
    const closed = once(server, 'exit')
    server.kill()
    await closed
  }
  await rm(directory, {recursive:true, force:true})
}
