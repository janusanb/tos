import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

const disallowedPaths = [
  /^data\/analyzed\/(?!\.gitkeep$)/,
  /^data\/raw\/(?!\.gitkeep$)/,
  /^dist\//,
  /^node_modules\//,
]

const secretPatterns = [
  {
    name: 'Google API key',
    pattern: /AIza[0-9A-Za-z_-]{20,}/,
  },
  {
    name: 'configured Gemini API key',
    pattern: /^GEMINI_API_KEY\s*=\s*(?!your_api_key_here(?:\s|$))\S+/m,
  },
  {
    name: 'private key',
    pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  },
]

async function publicFiles() {
  const { stdout } = await execFileAsync(
    'git',
    ['ls-files', '--cached', '--others', '--exclude-standard', '-z'],
    { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 },
  )

  return stdout.split('\0').filter(Boolean)
}

async function main() {
  const files = await publicFiles()
  const findings = []

  for (const file of files) {
    const isPrivateEnvironmentFile = file.startsWith('.env') && file !== '.env.example'
    if (isPrivateEnvironmentFile || disallowedPaths.some((pattern) => pattern.test(file))) {
      findings.push(`${file}: generated or private path would be published`)
      continue
    }

    let content
    try {
      content = await readFile(file, 'utf8')
    } catch {
      continue
    }

    for (const { name, pattern } of secretPatterns) {
      if (pattern.test(content)) {
        findings.push(`${file}: possible ${name}`)
      }
    }
  }

  if (findings.length > 0) {
    throw new Error(`Public release check failed:\n- ${findings.join('\n- ')}`)
  }

  console.log(`Public release check passed (${files.length} files inspected).`)
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
