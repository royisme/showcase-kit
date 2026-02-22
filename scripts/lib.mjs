import { mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { z } from 'zod'

const actionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('goto'), url: z.string().url() }),
  z.object({ type: z.literal('wait'), ms: z.number().int().positive() }),
  z.object({ type: z.literal('click'), selector: z.string().min(1) }),
  z.object({ type: z.literal('fill'), selector: z.string().min(1), text: z.string() }),
  z.object({ type: z.literal('press'), key: z.string().min(1) }),
  z.object({ type: z.literal('waitForSelector'), selector: z.string().min(1), timeoutMs: z.number().int().positive().optional() })
])

export const scenarioSchema = z.object({
  name: z.string().min(1),
  outputDir: z.string().default('artifacts'),
  terminal: z
    .object({
      enabled: z.boolean().default(false),
      cwd: z.string().default('.'),
      outputFile: z.string().default('terminal.mp4'),
      width: z.number().int().positive().default(1200),
      height: z.number().int().positive().default(720),
      fontSize: z.number().int().positive().default(18),
      commands: z.array(z.string()).default([]),
      delayAfterCommandSec: z.number().positive().default(1.2)
    })
    .default({ enabled: false, commands: [] }),
  ui: z.object({
    enabled: z.boolean().default(true),
    cwd: z.string().default('.'),
    url: z.string().url(),
    outputFile: z.string().default('ui.webm'),
    viewport: z
      .object({ width: z.number().int().positive().default(1440), height: z.number().int().positive().default(900) })
      .default({ width: 1440, height: 900 }),
    recordVideo: z
      .object({ width: z.number().int().positive().default(1440), height: z.number().int().positive().default(900) })
      .default({ width: 1440, height: 900 }),
    actions: z.array(actionSchema).default([]),
    startup: z
      .object({
        enabled: z.boolean().default(false),
        command: z.string().optional(),
        args: z.array(z.string()).default([]),
        readyUrl: z.string().url().optional(),
        timeoutMs: z.number().int().positive().default(60000)
      })
      .default({ enabled: false, args: [] })
  }),
  compose: z
    .object({
      enabled: z.boolean().default(true),
      outputFile: z.string().default('demo.mp4'),
      layout: z.enum(['side-by-side', 'stacked']).default('side-by-side'),
      width: z.number().int().positive().default(1920),
      height: z.number().int().positive().default(1080),
      background: z.string().default('#0b1220')
    })
    .default({ enabled: true }),
  gif: z
    .object({
      enabled: z.boolean().default(true),
      inputFile: z.string().default('demo.mp4'),
      outputFile: z.string().default('demo.gif'),
      fps: z.number().int().positive().default(12),
      width: z.number().int().positive().default(1280)
    })
    .default({ enabled: true })
})

export async function loadScenario(scenarioPath) {
  const fullPath = path.resolve(process.cwd(), scenarioPath)
  const content = await readFile(fullPath, 'utf8')
  const parsed = scenarioSchema.parse(JSON.parse(content))

  const baseDir = path.dirname(fullPath)
  const outputDir = path.isAbsolute(parsed.outputDir)
    ? parsed.outputDir
    : path.resolve(process.cwd(), parsed.outputDir)
  await mkdir(outputDir, { recursive: true })

  return { scenario: parsed, baseDir, outputDir, fullPath }
}

export async function runCommand(cmd, args, options = {}) {
  const { cwd = process.cwd(), stdio = 'inherit', shell = false } = options
  return await new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd, stdio, shell })
    child.on('error', reject)
    child.on('exit', (code) => {
      if (code === 0) resolve()
      else reject(new Error(`${cmd} exited with code ${code}`))
    })
  })
}

export async function commandExists(command) {
  return await new Promise((resolve) => {
    const child = spawn('which', [command], { stdio: 'ignore' })
    child.on('exit', (code) => resolve(code === 0))
    child.on('error', () => resolve(false))
  })
}

export async function waitForUrl(url, timeoutMs) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url, { method: 'GET' })
      if (res.status < 500) return
    } catch {
      // ignore retry
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error(`Timed out waiting for URL: ${url}`)
}

export function absoluteFrom(baseDir, maybeRelative) {
  return path.isAbsolute(maybeRelative) ? maybeRelative : path.resolve(baseDir, maybeRelative)
}
