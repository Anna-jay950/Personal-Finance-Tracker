import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const frontendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const projectDirectory = resolve(frontendDirectory, '..')
const viteEntrypoint = resolve(frontendDirectory, 'node_modules', 'vite', 'bin', 'vite.js')
const pythonInVenv = resolve(projectDirectory, '.venv', 'Scripts', 'python.exe')

if (!existsSync(viteEntrypoint)) {
  console.error('Frontend dependencies are missing. Run "npm install" in the frontend directory.')
  process.exit(1)
}

const python = process.env.PYTHON || (existsSync(pythonInVenv) ? pythonInVenv : 'python')
const children = []
let stopping = false

function stop(exitCode = 0) {
  if (stopping) return
  stopping = true
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) child.kill()
  }
  process.exitCode = exitCode
}

function start(label, command, args, cwd) {
  const child = spawn(command, args, { cwd, stdio: 'inherit' })
  children.push(child)

  child.once('error', (error) => {
    console.error(`Could not start ${label}: ${error.message}`)
    if (label === 'the API') {
      console.error('Install Python dependencies with: python -m pip install -r requirements.txt')
    }
    stop(1)
  })

  child.once('exit', (code, signal) => {
    if (stopping) return
    if (code !== 0) {
      console.error(`${label} exited ${signal ? `after ${signal}` : `with code ${code}`}.`)
      if (label === 'the API') {
        console.error('Install Python dependencies with: python -m pip install -r requirements.txt')
      }
    }
    stop(code ?? 1)
  })
}

process.on('SIGINT', () => stop(0))
process.on('SIGTERM', () => stop(0))

start(
  'the API',
  python,
  ['-m', 'uvicorn', 'backend.api:app', '--host', '127.0.0.1', '--port', '8000'],
  projectDirectory,
)
start('Vite', process.execPath, [viteEntrypoint], frontendDirectory)

console.log('Starting the API at http://127.0.0.1:8000 and the frontend via Vite.')
