import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import dotenv from 'dotenv'
import { COMPANIES } from './rubric.js'

dotenv.config({ path: resolve('.env.local'), quiet: true })

function printHelp() {
  console.log(`
Generate a local Terms of Service comparison.

Usage:
  npm run generate
  npm run generate -- --company bitwarden
  npm run generate -- --company bitwarden --skip-fetch

Options:
  --company <slug>  Process one company instead of all six
  --skip-fetch      Reuse an existing data/raw/<slug>.txt file
  --help            Show this help

Companies:
  ${Object.keys(COMPANIES).join(', ')}
`.trim())
}

function parseArgs(args) {
  if (args.includes('--help')) {
    return { help: true }
  }

  let company = null
  let skipFetch = false

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index]

    if (argument === '--skip-fetch') {
      skipFetch = true
      continue
    }

    if (argument === '--company') {
      company = args[index + 1]
      if (!company || company.startsWith('--')) {
        throw new Error('--company requires a slug')
      }
      index += 1
      continue
    }

    throw new Error(`Unknown option "${argument}". Run with --help for usage.`)
  }

  if (company && !COMPANIES[company]) {
    throw new Error(`Unknown company "${company}". Choose: ${Object.keys(COMPANIES).join(', ')}`)
  }

  return { company, skipFetch }
}

function runScript(scriptName, company) {
  const forwardedArgs = company ? ['--company', company] : []
  const childEnvironment = { ...process.env }

  if (scriptName === 'fetch.js') {
    delete childEnvironment.GEMINI_API_KEY
  }

  return new Promise((resolveRun, rejectRun) => {
    const child = spawn(
      process.execPath,
      [resolve('scripts', scriptName), ...forwardedArgs],
      {
        env: childEnvironment,
        stdio: 'inherit',
        shell: false,
      },
    )

    child.on('error', rejectRun)
    child.on('exit', (code, signal) => {
      if (signal) {
        rejectRun(new Error(`${scriptName} was terminated by ${signal}`))
      } else if (code !== 0) {
        rejectRun(new Error(`${scriptName} exited with status ${code}`))
      } else {
        resolveRun()
      }
    })
  })
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  if (options.help) {
    printHelp()
    return
  }

  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_api_key_here') {
    throw new Error(
      'GEMINI_API_KEY is missing. Copy .env.example to .env.local and add your own key.',
    )
  }

  if (!options.skipFetch) {
    await runScript('fetch.js', options.company)
  }
  await runScript('analyze.js', options.company)

  console.log('\nGeneration complete. Run "npm run dev" to view your local comparison.')
  console.log('Generated data is gitignored and will not be published accidentally.')
}

main().catch((error) => {
  console.error(`Generation failed: ${error.message}`)
  process.exitCode = 1
})
