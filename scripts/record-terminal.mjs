import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { absoluteFrom, commandExists, loadScenario, runCommand } from './lib.mjs'

function escapeForVhs(input) {
  return input.replaceAll('\\', '\\\\').replaceAll('"', '\\"')
}

async function main() {
  const scenarioArg = process.argv.includes('--scenario')
    ? process.argv[process.argv.indexOf('--scenario') + 1]
    : 'scenarios/glidekit.todo.json'

  if (!scenarioArg) throw new Error('Missing --scenario <path>')

  const { scenario, baseDir, outputDir } = await loadScenario(scenarioArg)
  if (!scenario.terminal.enabled) {
    console.log('Terminal recording disabled by scenario.')
    return
  }

  const hasVhs = await commandExists('vhs')
  if (!hasVhs) {
    throw new Error('Missing dependency: `vhs` not found. Install from https://github.com/charmbracelet/vhs')
  }

  const outputFile = path.join(outputDir, scenario.terminal.outputFile)
  const tapePath = path.join(outputDir, 'terminal.tape')
  const lines = []

  lines.push(`Output \"${outputFile}\"`)
  lines.push(`Set Width ${scenario.terminal.width}`)
  lines.push(`Set Height ${scenario.terminal.height}`)
  lines.push(`Set FontSize ${scenario.terminal.fontSize}`)
  lines.push('Set Theme "Catppuccin Mocha"')
  lines.push('Set TypingSpeed 50ms')
  lines.push('Hide')

  const terminalCwd = absoluteFrom(baseDir, scenario.terminal.cwd)
  lines.push(`Type \"cd ${escapeForVhs(terminalCwd)}\"`)
  lines.push('Enter')
  lines.push('Sleep 500ms')

  for (const command of scenario.terminal.commands) {
    lines.push(`Type \"${escapeForVhs(command)}\"`)
    lines.push('Enter')
    lines.push(`Sleep ${Math.round(scenario.terminal.delayAfterCommandSec * 1000)}ms`)
  }

  await writeFile(tapePath, lines.join('\n'))
  await runCommand('vhs', [tapePath], { cwd: outputDir })

  console.log(`Terminal video saved: ${outputFile}`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
