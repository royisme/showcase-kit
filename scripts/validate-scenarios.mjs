import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { scenarioSchema } from './lib.mjs'

async function main() {
  const scenariosDir = path.resolve(process.cwd(), 'scenarios')
  const files = (await readdir(scenariosDir)).filter((file) => file.endsWith('.json'))

  if (files.length === 0) {
    throw new Error('No scenario files found in scenarios/')
  }

  for (const file of files) {
    const fullPath = path.join(scenariosDir, file)
    const raw = await readFile(fullPath, 'utf8')
    const parsed = JSON.parse(raw)
    scenarioSchema.parse(parsed)
    console.log(`Validated scenario: ${file}`)
  }

  console.log(`Scenario validation passed (${files.length} files).`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
