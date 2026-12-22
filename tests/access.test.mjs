import test from 'node:test'
import assert from 'node:assert/strict'
import { accessConfig, isAllowedHost, isAllowedOrigin } from '../src/access.mjs'

test('Default local mode allows only localhost and 127.0.0.1 on the active port', () => {
  const config = accessConfig({})
  assert.equal(config.mode, 'local')
  assert.equal(isAllowedHost('127.0.0.1:4317', 4317, config), true)
  assert.equal(isAllowedHost('localhost:4317', 4317, config), true)
  assert.equal(isAllowedHost('nva.example.com', 4317, config), false)
  assert.equal(isAllowedHost('localhost:9999', 4317, config), false)
  assert.equal(isAllowedOrigin('http://127.0.0.1:4317', '127.0.0.1:4317', config), true)
  assert.equal(isAllowedOrigin('https://127.0.0.1:4317', '127.0.0.1:4317', config), false)
})

test('Public mode without NVA_ALLOWED_HOSTS permits domain hosts and https origins', () => {
  const config = accessConfig({ NVA_MODE: 'public' })
  assert.equal(config.mode, 'public')
  assert.equal(isAllowedHost('nva.example.com', 4317, config), true)
  assert.equal(isAllowedHost('127.0.0.1:4317', 4317, config), true)
  assert.equal(isAllowedOrigin('https://nva.example.com', 'nva.example.com', config), true)
  assert.equal(isAllowedOrigin('http://nva.example.com', 'nva.example.com', config), true)
  assert.equal(isAllowedOrigin('https://evil.example.com', 'nva.example.com', config), false)
  assert.equal(isAllowedOrigin(undefined, 'nva.example.com', config), false)
})

test('Public mode with NVA_ALLOWED_HOSTS restricts domains while keeping local healthcheck', () => {
  const config = accessConfig({
    NVA_MODE: 'public',
    NVA_ALLOWED_HOSTS: 'https://nva.example.com/, internal.corp:8443'
  })
  assert.deepEqual(config.allowedHosts, ['nva.example.com', 'internal.corp:8443'])
  assert.equal(isAllowedHost('nva.example.com', 4317, config), true)
  assert.equal(isAllowedHost('internal.corp:8443', 4317, config), true)
  assert.equal(isAllowedHost('127.0.0.1:4317', 4317, config), true)
  assert.equal(isAllowedHost('other.example.com', 4317, config), false)
})

