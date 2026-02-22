import { mkdir, writeFile, readFile } from 'node:fs/promises'
import path from 'node:path'
import http from 'node:http'
import { runCommand } from './lib.mjs'

const PORT = 4173

async function startServer() {
  const root = path.resolve(process.cwd(), 'templates/smoke')

  const server = http.createServer(async (req, res) => {
    const reqPath = req.url === '/' ? '/index.html' : req.url
    const filePath = path.join(root, reqPath)

    try {
      const content = await readFile(filePath, 'utf8')
      const contentType = reqPath.endsWith('.css') ? 'text/css' : 'text/html'
      res.writeHead(200, { 'Content-Type': contentType })
      res.end(content)
    } catch {
      res.writeHead(404)
      res.end('Not Found')
    }
  })

  await new Promise((resolve, reject) => {
    server.listen(PORT, '127.0.0.1', () => resolve())
    server.on('error', reject)
  })

  return server
}

async function main() {
  const outputDir = path.resolve(process.cwd(), 'artifacts/smoke')
  await mkdir(outputDir, { recursive: true })

  const scenarioPath = path.join(outputDir, 'scenario.smoke.json')
  const scenario = {
    name: 'Smoke Scenario',
    outputDir,
    terminal: {
      enabled: false,
      commands: [],
    },
    ui: {
      enabled: true,
      cwd: '.',
      url: `http://127.0.0.1:${PORT}`,
      outputFile: 'ui.webm',
      viewport: { width: 1280, height: 720 },
      recordVideo: { width: 1280, height: 720 },
      startup: { enabled: false },
      actions: [
        { type: 'waitForSelector', selector: '#title', timeoutMs: 5000 },
        { type: 'click', selector: '#counter-btn' },
        { type: 'click', selector: '#counter-btn' },
        { type: 'wait', ms: 600 },
      ],
    },
    compose: {
      enabled: true,
      outputFile: 'demo.mp4',
      layout: 'side-by-side',
      width: 1280,
      height: 720,
      background: '#0b1220',
    },
    gif: {
      enabled: true,
      inputFile: 'demo.mp4',
      outputFile: 'demo.gif',
      fps: 10,
      width: 960,
    },
  }

  await writeFile(scenarioPath, `${JSON.stringify(scenario, null, 2)}\n`)

  const server = await startServer()

  try {
    await runCommand('node', ['scripts/record-ui.mjs', '--scenario', scenarioPath])
    await runCommand('node', ['scripts/compose-video.mjs', '--scenario', scenarioPath])
    await runCommand('node', ['scripts/to-gif.mjs', '--scenario', scenarioPath])
    console.log('Smoke pipeline passed.')
  } finally {
    server.close()
  }
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
