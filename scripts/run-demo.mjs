import { spawn } from 'node:child_process'

function runNodeScript(script, scenario) {
  return new Promise((resolve, reject) => {
    const child = spawn('node', [script, '--scenario', scenario], { stdio: 'inherit' })
    child.on('error', reject)
    child.on('exit', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`${script} failed with code ${code}`))
    })
  })
}

async function main() {
  const scenario = process.argv.includes('--scenario')
    ? process.argv[process.argv.indexOf('--scenario') + 1]
    : 'scenarios/glidekit.todo.json'

  await runNodeScript('scripts/record-terminal.mjs', scenario)
  await runNodeScript('scripts/record-ui.mjs', scenario)
  await runNodeScript('scripts/compose-video.mjs', scenario)
  await runNodeScript('scripts/to-gif.mjs', scenario)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
