import path from 'node:path'
import { absoluteFrom, commandExists, loadScenario, runCommand } from './lib.mjs'

async function main() {
  const scenarioArg = process.argv.includes('--scenario')
    ? process.argv[process.argv.indexOf('--scenario') + 1]
    : 'scenarios/glidekit.todo.json'

  if (!scenarioArg) throw new Error('Missing --scenario <path>')

  const hasFfmpeg = await commandExists('ffmpeg')
  if (!hasFfmpeg) {
    throw new Error('Missing dependency: `ffmpeg` not found')
  }

  const { scenario, baseDir, outputDir } = await loadScenario(scenarioArg)
  if (!scenario.compose.enabled) {
    console.log('Compose disabled by scenario.')
    return
  }

  const uiFile = path.join(outputDir, scenario.ui.outputFile)
  const terminalFile = path.join(outputDir, scenario.terminal.outputFile)
  const outFile = path.join(outputDir, scenario.compose.outputFile)

  if (!scenario.terminal.enabled) {
    await runCommand('ffmpeg', ['-y', '-i', uiFile, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', outFile])
    console.log(`Composed video saved: ${outFile}`)
    return
  }

  const halfWidth = Math.floor(scenario.compose.width / 2)
  const fullHeight = scenario.compose.height
  const fullWidth = scenario.compose.width
  const halfHeight = Math.floor(scenario.compose.height / 2)
  const bg = scenario.compose.background

  const filter =
    scenario.compose.layout === 'side-by-side'
      ? `[0:v]scale=${halfWidth}:${fullHeight}:force_original_aspect_ratio=decrease,pad=${halfWidth}:${fullHeight}:(ow-iw)/2:(oh-ih)/2:${bg}[left];` +
        `[1:v]scale=${halfWidth}:${fullHeight}:force_original_aspect_ratio=decrease,pad=${halfWidth}:${fullHeight}:(ow-iw)/2:(oh-ih)/2:${bg}[right];` +
        '[left][right]hstack=inputs=2[v]'
      : `[0:v]scale=${fullWidth}:${halfHeight}:force_original_aspect_ratio=decrease,pad=${fullWidth}:${halfHeight}:(ow-iw)/2:(oh-ih)/2:${bg}[top];` +
        `[1:v]scale=${fullWidth}:${halfHeight}:force_original_aspect_ratio=decrease,pad=${fullWidth}:${halfHeight}:(ow-iw)/2:(oh-ih)/2:${bg}[bottom];` +
        '[top][bottom]vstack=inputs=2[v]'

  await runCommand('ffmpeg', [
    '-y',
    '-i',
    terminalFile,
    '-i',
    uiFile,
    '-filter_complex',
    filter,
    '-map',
    '[v]',
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    outFile,
  ])

  console.log(`Composed video saved: ${outFile}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
