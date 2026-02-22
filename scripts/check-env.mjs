import { commandExists } from './lib.mjs'

async function main() {
  const checks = [
    ['ffmpeg', await commandExists('ffmpeg')],
    ['vhs', await commandExists('vhs')],
    ['node', await commandExists('node')],
  ]

  console.table(
    checks.map(([name, ok]) => ({ tool: name, available: ok ? 'yes' : 'no' })),
  )

  if (!checks.find(([name]) => name === 'ffmpeg')?.[1]) {
    process.exitCode = 1
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
