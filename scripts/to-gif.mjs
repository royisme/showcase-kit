import path from 'node:path'
import { commandExists, loadScenario, runCommand } from './lib.mjs'

async function main() {
  const scenarioArg = process.argv.includes('--scenario')
    ? process.argv[process.argv.indexOf('--scenario') + 1]
    : 'scenarios/glidekit.todo.json'

  if (!scenarioArg) throw new Error('Missing --scenario <path>')

  const hasFfmpeg = await commandExists('ffmpeg')
  if (!hasFfmpeg) {
    throw new Error('Missing dependency: `ffmpeg` not found')
  }

  const { scenario, outputDir } = await loadScenario(scenarioArg)
  if (!scenario.gif.enabled) {
    console.log('GIF export disabled by scenario.')
    return
  }

  const inputFile = path.join(outputDir, scenario.gif.inputFile)
  const outputFile = path.join(outputDir, scenario.gif.outputFile)
  const paletteFile = path.join(outputDir, 'palette.png')
  const scaleExpr = `scale=${scenario.gif.width}:-1:flags=lanczos`

  await runCommand('ffmpeg', [
    '-y',
    '-i',
    inputFile,
    '-vf',
    `fps=${scenario.gif.fps},${scaleExpr},palettegen`,
    paletteFile,
  ])

  await runCommand('ffmpeg', [
    '-y',
    '-i',
    inputFile,
    '-i',
    paletteFile,
    '-lavfi',
    `fps=${scenario.gif.fps},${scaleExpr}[x];[x][1:v]paletteuse`,
    outputFile,
  ])

  console.log(`GIF saved: ${outputFile}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
