import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import * as cheerio from 'cheerio'
import { COMPANIES } from './rubric.js'

const RAW_DIRECTORY = resolve('data/raw')
const MINIMUM_DOCUMENT_LENGTH = 2_000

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

function htmlToPlainText(html) {
  const $ = cheerio.load(html)

  $('script, style, noscript, svg, nav, footer, header, form, iframe').remove()
  $('br').replaceWith('\n')
  $('p, li, h1, h2, h3, h4, h5, h6, blockquote, section, article, div').each(
    (_, element) => {
      $(element).append('\n')
    },
  )

  const primaryContent = $('main').first().length
    ? $('main').first().text()
    : $('article').first().length
      ? $('article').first().text()
      : $('body').text()

  return primaryContent
    .replace(/\u00a0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function markdownToPlainText(markdown) {
  return markdown
    .replace(/^Title:.*\n+/m, '')
    .replace(/^URL Source:.*\n+/m, '')
    .replace(/^Markdown Content:\s*\n+/m, '')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/(\*\*|__)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

async function fetchDocument(slug) {
  const company = COMPANIES[slug]
  console.log(`Fetching ${company.name}…`)

  const sourceUrls = company.source_urls ?? [company.document_url]
  const documents = []

  for (const sourceUrl of sourceUrls) {
    const response = await fetch(sourceUrl, {
      redirect: 'follow',
      headers: {
        Accept: 'text/html,application/xhtml+xml,text/plain,text/markdown',
        'Accept-Language': 'en-US,en;q=0.9',
        'User-Agent':
          'TermsCompared/1.0 (public-interest terms research; contact via repository)',
      },
      signal: AbortSignal.timeout(45_000),
    })

    if (!response.ok) {
      throw new Error(`${company.name} returned HTTP ${response.status} for ${sourceUrl}`)
    }

    const contentType = response.headers.get('content-type') ?? ''
    const body = await response.text()
    documents.push(
      contentType.includes('text/html') ? htmlToPlainText(body) : markdownToPlainText(body),
    )
  }

  const text = documents.join('\n\n--- NEXT INCORPORATED DOCUMENT ---\n\n')
  if (text.length < MINIMUM_DOCUMENT_LENGTH) {
    throw new Error(
      `${company.name} produced only ${text.length} characters; the page may be client-rendered or blocked`,
    )
  }

  const outputPath = resolve(RAW_DIRECTORY, `${slug}.txt`)
  await writeFile(outputPath, `${text}\n`, 'utf8')
  console.log(`  Wrote ${text.length.toLocaleString()} characters to ${outputPath}`)
}

async function main() {
  const slugs = requestedSlugs(process.argv.slice(2))
  await mkdir(RAW_DIRECTORY, { recursive: true })

  const failures = []
  for (const slug of slugs) {
    try {
      await fetchDocument(slug)
    } catch (error) {
      failures.push(`${COMPANIES[slug].name}: ${error.message}`)
      console.error(`  Failed: ${error.message}`)
    }
  }

  if (failures.length > 0) {
    throw new Error(`Could not fetch ${failures.length} document(s):\n${failures.join('\n')}`)
  }
}

main().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
