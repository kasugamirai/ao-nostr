// Deploy the app's Lua processes to AO mainnet (HyperBEAM).
//
// Usage:
//   node scripts/deploy-hb.mjs [--wallet path/to/wallet.json]
//
// If --wallet is not given, a new wallet is generated and saved to
// ./wallet-hb.json (keep it: its owner controls Eval on the processes).
// Prints the new process IDs to paste into src/app/util/consts.ts.

import { connect, createSigner } from '@permaweb/aoconnect'
import Arweave from 'arweave'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const HB_NODE = process.env.HB_NODE || 'https://cache.forward.computer'
const SCHEDULER = 'n_XZJhUnmldNFo4dhajoPZWhBXuJk-OcQr5JQ49c4Zo'   // mainnet scheduler (aos 2.x default)
const AOS_SQLITE_MODULE = 'ei1VSwheQnNIG87iqlwxiQk-sWY5ikj4DFBxcpFZ-S4' // aos sqlite module

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const LUA_DIR = path.resolve(__dirname, '../../lua')

const PROCESSES = [
  { name: 'ao-nostr-relay', file: 'relay-hb.lua', constName: 'NOSTR_TEST' },
  { name: 'ao-nostr-life-app', file: 'life-app-hb.lua', constName: 'AO_TWITTER' },
]

const walletArgIdx = process.argv.indexOf('--wallet')
const walletPath = walletArgIdx > -1 ? process.argv[walletArgIdx + 1] : './wallet-hb.json'

const arweave = Arweave.init({})

async function getWallet() {
  if (fs.existsSync(walletPath)) {
    console.log('using wallet:', walletPath)
    return JSON.parse(fs.readFileSync(walletPath, 'utf8'))
  }
  console.log('generating new wallet at:', walletPath)
  const w = await arweave.wallets.generate()
  fs.writeFileSync(walletPath, JSON.stringify(w))
  return w
}

const wallet = await getWallet()
console.log('wallet address:', await arweave.wallets.jwkToAddress(wallet))

const { spawn, message, result } = connect({
  MODE: 'mainnet',
  signer: createSigner(wallet),
  URL: HB_NODE,
  SCHEDULER,
})

const authority = (await fetch(`${HB_NODE}/~meta@1.0/info/address`).then(r => r.text())).trim()
console.log('node authority:', authority)

const deployed = []
for (const p of PROCESSES) {
  const lua = fs.readFileSync(path.join(LUA_DIR, p.file), 'utf8')
  console.log(`\nspawning ${p.name} (${p.file}, ${lua.length} bytes)...`)

  const processId = await spawn({
    module: AOS_SQLITE_MODULE,
    authority,
    tags: [
      { name: 'Name', value: p.name },
      { name: 'aos-version', value: '2.0.11' },
    ],
    data: `print("${p.name} boot")`,
  })
  console.log('  process id:', processId)

  const slot = await message({
    process: processId,
    tags: [{ name: 'Action', value: 'Eval' }],
    data: lua,
  })
  const r = await result({ process: processId, slot })
  if (r?.Error) {
    console.error('  EVAL ERROR:', r.Error)
    process.exitCode = 1
  } else {
    console.log('  eval ok:', JSON.stringify(r?.Output?.data ?? '').slice(0, 120))
  }
  deployed.push({ ...p, processId })
}

console.log('\n=== paste into src/app/util/consts.ts ===')
for (const d of deployed) {
  console.log(`export const ${d.constName} = "${d.processId}";`)
}
console.log(`export const HB_NODE = "${HB_NODE}";`)
