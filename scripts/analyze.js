import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai'
import dotenv from 'dotenv'
import {
  COMPANIES,
  CONFIDENCE_LEVELS,
  DIMENSIONS,
  VERDICTS,
  buildPrompt,
} from './rubric.js'

dotenv.config({ path: resolve('.env.local'), quiet: true })

const RAW_DIRECTORY = resolve('data/raw')
const ANALYZED_DIRECTORY = resolve('data/analyzed')
const MODEL_NAME = 'gemini-flash-latest'

const responseSchema = {
  type: SchemaType.OBJECT,
  properties: {
    findings: {
      type: SchemaType.ARRAY,
      minItems: DIMENSIONS.length,
      maxItems: DIMENSIONS.length,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          dimension: {
            type: SchemaType.STRING,
            enum: DIMENSIONS.map(({ key }) => key),
          },
          verdict: {
            type: SchemaType.STRING,
            enum: VERDICTS,
          },
          explanation: {
            type: SchemaType.STRING,
          },
          quote: {
            type: SchemaType.STRING,
          },
          confidence: {
            type: SchemaType.STRING,
            enum: CONFIDENCE_LEVELS,
          },
        },
        required: ['dimension', 'verdict', 'explanation', 'quote', 'confidence'],
      },
    },
  },
  required: ['findings'],
}

function requestedSlugs(args) {
  const companyFlag = args.indexOf('--company')

  if (companyFlag === -1) {
    return Object.keys(COMPANIES)
  }

  const slug = args[companyFlag + 1]
  if (!slug || !COMPANIES[slug]) {
    throw new Error(
      `Unknown or missing company slug. Choose one of: ${Object.keys(COMPANIES).join(', ')}`,
    )
  }

  return [slug]
}

function normalizeWhitespace(value) {
  return value.replace(/\s+/g, ' ').trim()
}

export function verifyFindings(findings, sourceText) {
  if (!Array.isArray(findings) || findings.length !== DIMENSIONS.length) {
    throw new Error(`Expected exactly ${DIMENSIONS.length} findings`)
  }

  const expectedDimensions = DIMENSIONS.map(({ key }) => key)
  const actualDimensions = findings.map(({ dimension }) => dimension)

  if (new Set(actualDimensions).size !== DIMENSIONS.length) {
    throw new Error('Every dimension must appear exactly once')
  }

  for (const dimension of expectedDimensions) {
    if (!actualDimensions.includes(dimension)) {
      throw new Error(`Missing finding for dimension "${dimension}"`)
    }
  }

  const normalizedSource = normalizeWhitespace(sourceText)

  for (const finding of findings) {
    if (!VERDICTS.includes(finding.verdict)) {
      throw new Error(`${finding.dimension}: invalid verdict "${finding.verdict}"`)
    }
    if (!CONFIDENCE_LEVELS.includes(finding.confidence)) {
      throw new Error(`${finding.dimension}: invalid confidence "${finding.confidence}"`)
    }
    if (!finding.explanation?.trim()) {
      throw new Error(`${finding.dimension}: explanation is empty`)
    }

    if (finding.verdict === 'not_addressed') {
      if (finding.quote?.trim()) {
        throw new Error(`${finding.dimension}: not_addressed findings must have an empty quote`)
      }
      finding.quote = ''
      continue
    }

    if (!finding.quote?.trim()) {
      throw new Error(`${finding.dimension}: supported findings must include a quote`)
    }

    const normalizedQuote = normalizeWhitespace(finding.quote)
    if (!normalizedSource.includes(normalizedQuote)) {
      throw new Error(
        `${finding.dimension}: quote does not appear verbatim in the source:\n"${finding.quote}"`,
      )
    }
  }

  return findings
}

async function generateWithRetry(model, prompt, maxAttempts = 4) {
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await model.generateContent(prompt)
    } catch (error) {
      const isTransient = /\b(429|500|502|503|504)\b/.test(error.message)
      if (!isTransient || attempt === maxAttempts) {
        throw error
      }

      const delay = 2 ** attempt * 1_000
      console.warn(`  Gemini is temporarily unavailable; retrying in ${delay / 1_000}s…`)
      await new Promise((resolveDelay) => setTimeout(resolveDelay, delay))
    }
  }

  throw new Error('Gemini request exhausted all retry attempts')
}

async function analyzeDocument(model, slug) {
  const company = COMPANIES[slug]
  const sourcePath = resolve(RAW_DIRECTORY, `${slug}.txt`)
  const sourceText = await readFile(sourcePath, 'utf8')

  console.log(`Analyzing ${company.name} with ${MODEL_NAME}…`)
  const result = await generateWithRetry(model, buildPrompt(company.name, sourceText))
  const parsed = JSON.parse(result.response.text())
  const findings = verifyFindings(parsed.findings, sourceText)

  const analysis = {
    company: company.name,
    document_url: company.document_url,
    retrieved_date: new Date().toISOString().slice(0, 10),
    findings,
  }

  const outputPath = resolve(ANALYZED_DIRECTORY, `${slug}.json`)
  await writeFile(outputPath, `${JSON.stringify(analysis, null, 2)}\n`, 'utf8')
  console.log(`  Verified ${findings.filter(({ quote }) => quote).length} quotes and wrote ${outputPath}`)
}

async function main() {
  const slugs = requestedSlugs(process.argv.slice(2))
  const apiKey = process.env.GEMINI_API_KEY

  if (!apiKey || apiKey === 'your_api_key_here') {
    throw new Error(
      'GEMINI_API_KEY is missing. Copy .env.example to .env.local and add your Gemini API key.',
    )
  }

  await mkdir(ANALYZED_DIRECTORY, { recursive: true })

  const client = new GoogleGenerativeAI(apiKey)
  const model = client.getGenerativeModel({
    model: MODEL_NAME,
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema,
      temperature: 0.1,
    },
  })

  const failures = []
  for (const slug of slugs) {
    try {
      await analyzeDocument(model, slug)
    } catch (error) {
      failures.push(`${COMPANIES[slug].name}: ${error.message}`)
      console.error(`  Failed: ${error.message}`)
    }
  }

  if (failures.length > 0) {
    throw new Error(`Could not analyze ${failures.length} document(s):\n${failures.join('\n')}`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
