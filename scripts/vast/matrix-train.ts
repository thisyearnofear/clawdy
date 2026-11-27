/**
 * Vast.ai showcase: train the champion matrix and account for what it cost.
 *
 * Design (see docs/VAST_SHOWCASE.md):
 * - Work units are (cell x seed). Each cell trains several independent seeds
 *   because ES fitness is noisy and honest practice selects over runs rather
 *   than trusting one.
 * - Selection is measured, not assumed: after training, every seed gets the
 *   eval-es held-out proof (hidden variants, both sides, every house bot) and
 *   the best aggregate margin becomes the cell champion.
 * - Everything lands in `<out>/manifest.json`: wall-clock per unit, per-seed
 *   margins, selection result — so cost-per-champion is a measurement.
 *
 *   npx tsx scripts/vast/matrix-train.ts [--out vast-out] [--gens 250] [--pairs 12] [--tasks 4] [--seeds 11,12,13] [--parallel 1] [--cells all] [--cost-per-hour 0.5]
 *
 * Unit stdout/stderr go to `<out>/<unit>.log`. The manifest is rewritten after
 * every unit so a crash loses nothing.
 */
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync, copyFileSync, existsSync, createWriteStream } from 'node:fs'
import { cpus } from 'node:os'
import { resolve } from 'node:path'

interface UnitResult {
  unit: string
  cell: string
  seed: number
  checkpointPath: string
  wallClockMs: number
  exitCode: number | null
  error?: string
}

interface SeedEval {
  seed: number
  margins: Record<string, number>
  aggregateMargin: number
  wins: number
  matches: number
  wallClockMs: number
  error?: string
}

interface CellResult {
  cell: string
  seeds: SeedEval[]
  selectedSeed?: number
  championPath?: string
}

interface Manifest {
  startedAt: string
  finishedAt: string
  host: { cpus: number; parallel: number; workersPerUnit: number }
  config: { gens: number; pairs: number; tasks: number; seeds: number[] }
  totalWallClockMs: number
  instanceCostPerHourUsd?: number
  units: UnitResult[]
  cells: CellResult[]
}

function arg(name: string, fallback: number): number {
  const index = process.argv.indexOf(`--${name}`)
  return index === -1 ? fallback : Number(process.argv[index + 1])
}
function argStr(name: string, fallback: string): string {
  const index = process.argv.indexOf(`--${name}`)
  return index === -1 ? fallback : process.argv[index + 1]
}

const repoRoot = resolve(import.meta.dirname, '..', '..')

// The matrix: one open Rush brain plus the three Skirmish chassis brains.
// Raider trains steal-seek because that is what the chassis is for — house
// bots alone under-train contact play (see train-es.ts).
const CELLS: Record<string, { args: string[]; evalArgs: string[] }> = {
  rush: { args: [], evalArgs: [] },
  scout: { args: ['--chassis', 'scout', '--ruleset', 'skirmish'], evalArgs: ['--chassis', 'scout', '--ruleset', 'skirmish'] },
  hauler: { args: ['--chassis', 'hauler', '--ruleset', 'skirmish'], evalArgs: ['--chassis', 'hauler', '--ruleset', 'skirmish'] },
  raider: { args: ['--chassis', 'raider', '--ruleset', 'skirmish', '--steal-seek'], evalArgs: ['--chassis', 'raider', '--ruleset', 'skirmish'] },
}
const OPPONENTS = ['safe', 'greedy', 'weather', 'poach', 'starter']

function runScript(args: string[], logPath: string, append = false): Promise<{ exitCode: number | null; output: string }> {
  return new Promise((resolveRun) => {
    const child = spawn('npx', ['tsx', ...args], { cwd: repoRoot, stdio: ['ignore', 'pipe', 'pipe'] })
    const log = createWriteStream(logPath, append ? { flags: 'a' } : undefined)
    let output = ''
    child.stdout.on('data', (d) => { output += d.toString(); log.write(d) })
    child.stderr.on('data', (d) => { log.write(d) })
    child.on('close', (exitCode) => log.end(() => resolveRun({ exitCode, output })))
  })
}

/** Parse the `trained (...)` block margins out of eval-es stdout. */
function parseEval(output: string): { margins: Record<string, number>; aggregateMargin: number; wins: number; matches: number } | null {
  const trainedIndex = output.indexOf('trained (')
  if (trainedIndex === -1) return null
  const block = output.slice(trainedIndex)
  const margins: Record<string, number> = {}
  let wins = 0
  let matches = 0
  for (const opponent of OPPONENTS) {
    const match = block.match(new RegExp(`vs ${opponent}\\s+banked\\s+\\S+\\s+:\\s+\\S+\\s+margin\\s+(-?\\d+\\.\\d+)\\s+W-L-D\\s+(\\d+)-(\\d+)-(\\d+)`))
    if (!match) return null
    margins[opponent] = Number(match[1])
    wins += Number(match[2])
    matches += Number(match[2]) + Number(match[3]) + Number(match[4])
  }
  const aggregateMargin = OPPONENTS.reduce((sum, opponent) => sum + margins[opponent], 0) / OPPONENTS.length
  return { margins, aggregateMargin, wins, matches }
}

async function main() {
  const outDir = argStr('out', 'vast-out')
  const gens = arg('gens', 250)
  const pairs = arg('pairs', 12)
  const tasks = arg('tasks', 4)
  const seeds = argStr('seeds', '11,12,13').split(',').map(Number)
  const parallel = Math.max(1, arg('parallel', 1))
  const evalVariants = arg('eval-variants', 25)
  const cellsArg = argStr('cells', 'all')
  const cells = cellsArg === 'all' ? Object.keys(CELLS) : cellsArg.split(',').filter(c => c in CELLS)
  if (cells.length === 0) throw new Error(`no valid cells in --cells ${cellsArg}`)

  mkdirSync(resolve(repoRoot, outDir), { recursive: true })
  const workersPerUnit = Math.max(1, Math.floor((cpus().length - 1) / parallel))
  const manifest: Manifest = {
    startedAt: new Date().toISOString(),
    finishedAt: '',
    host: { cpus: cpus().length, parallel, workersPerUnit },
    config: { gens, pairs, tasks, seeds },
    totalWallClockMs: 0,
    units: [],
    cells: [],
  }
  const costIndex = process.argv.indexOf('--cost-per-hour')
  if (costIndex !== -1) manifest.instanceCostPerHourUsd = Number(process.argv[costIndex + 1])
  const save = () => {
    manifest.totalWallClockMs = Date.now() - started
    writeFileSync(resolve(repoRoot, outDir, 'manifest.json'), JSON.stringify(manifest, null, 2))
  }

  console.log(`matrix-train: cells [${cells.join(', ')}] x seeds [${seeds.join(',')}], parallel ${parallel} x ${workersPerUnit} workers on ${cpus().length} cores, gens ${gens} pairs ${pairs} tasks ${tasks}`)
  const started = Date.now()

  // ---- phase 1: train every (cell, seed) unit with a concurrency cap
  const queue = cells.flatMap(cell => seeds.map(seed => ({ cell, seed })))
  const running = new Set<Promise<void>>()
  const launch = async ({ cell, seed }: { cell: string; seed: number }) => {
    const unit = `${cell}-s${seed}`
    const checkpointPath = `${outDir}/${unit}.json`
    console.log(`  train ${unit} at ${new Date().toISOString()}`)
    const begin = Date.now()
    const { exitCode } = await runScript([
      'scripts/train-es.ts',
      '--gens', String(gens), '--pairs', String(pairs), '--tasks', String(tasks),
      '--seed', String(seed), '--workers', String(workersPerUnit),
      '--hub-prior', '1.5', '--save-every', '25',
      '--out', checkpointPath,
      ...CELLS[cell].args,
    ], resolve(repoRoot, outDir, `${unit}.log`))
    const result: UnitResult = { unit, cell, seed, checkpointPath, wallClockMs: Date.now() - begin, exitCode }
    if (exitCode !== 0 || !existsSync(resolve(repoRoot, checkpointPath))) result.error = `exit ${exitCode}; see ${outDir}/${unit}.log`
    manifest.units.push(result)
    console.log(`  done  ${unit} in ${(result.wallClockMs / 60000).toFixed(1)}min${result.error ? ` — FAILED` : ''}`)
    save()
  }
  while (queue.length > 0 || running.size > 0) {
    while (queue.length > 0 && running.size < parallel) {
      const unit = queue.shift()!
      const p = launch(unit).finally(() => running.delete(p))
      running.add(p)
    }
    await Promise.race(running)
  }

  // ---- phase 2 (serial): held-out proof per seed, select each cell's champion
  for (const cell of cells) {
    const cellResult: CellResult = { cell, seeds: [] }
    const trained = manifest.units.filter(u => u.cell === cell && !u.error)
    for (const unit of trained) {
      const begin = Date.now()
      const { exitCode, output } = await runScript([
        'scripts/eval-es.ts', unit.checkpointPath,
        '--workers', String(cpus().length - 1),
        '--variants', String(evalVariants),
        ...CELLS[cell].evalArgs,
      ], resolve(repoRoot, outDir, `${unit.unit}.log`), true)
      const parsed = exitCode === 0 ? parseEval(output) : null
      const seedEval: SeedEval = {
        seed: unit.seed,
        margins: parsed?.margins ?? {},
        aggregateMargin: parsed?.aggregateMargin ?? -Infinity,
        wins: parsed?.wins ?? 0,
        matches: parsed?.matches ?? 0,
        wallClockMs: Date.now() - begin,
        ...(parsed ? {} : { error: `eval unparseable/failed (exit ${exitCode})` }),
      }
      cellResult.seeds.push(seedEval)
      console.log(`  eval  ${unit.unit}: aggregate margin ${seedEval.aggregateMargin.toFixed(2)}, wins ${seedEval.wins}/${seedEval.matches}${seedEval.error ? ' — FAILED' : ''}`)
      save()
    }
    const viable = cellResult.seeds.filter(s => !s.error)
    if (viable.length > 0) {
      const best = viable.reduce((a, b) => (b.aggregateMargin > a.aggregateMargin ? b : a))
      cellResult.selectedSeed = best.seed
      cellResult.championPath = `${outDir}/${cell}-champion.json`
      copyFileSync(resolve(repoRoot, `${outDir}/${cell}-s${best.seed}.json`), resolve(repoRoot, cellResult.championPath))
      console.log(`  cell  ${cell}: selected seed ${best.seed} -> ${cellResult.championPath}`)
    }
    manifest.cells.push(cellResult)
    save()
  }

  manifest.finishedAt = new Date().toISOString()
  save()
  const okCells = manifest.cells.filter(c => c.selectedSeed !== undefined).length
  console.log(`\nmatrix complete: ${okCells}/${cells.length} champions proven, wall clock ${(manifest.totalWallClockMs / 3600000).toFixed(2)}h on ${manifest.host.cpus} cores`)
  if (manifest.instanceCostPerHourUsd) {
    const cost = (manifest.totalWallClockMs / 3600000) * manifest.instanceCostPerHourUsd
    console.log(`instance cost at $${manifest.instanceCostPerHourUsd}/h: $${cost.toFixed(2)} total, $${(cost / Math.max(1, okCells)).toFixed(2)} per proven champion`)
  }
  if (okCells < cells.length) process.exitCode = 1
}

main().catch(error => { console.error(error); process.exit(1) })
