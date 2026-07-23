# Terms, Compared.

An open-source tool for generating a source-linked comparison of password
manager Terms of Service. This repository intentionally contains no downloaded
terms and no generated analysis.

The project has two separate phases:

1. A local Node script fetches the source documents, sends them to Gemini, and
   verifies every quoted clause against the downloaded text.
2. A static React site reads the generated JSON. It has no backend and never
   receives your API key.

## Requirements

- Node.js 22 or newer
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/app/apikey)

## Generate your comparison

```bash
npm install
cp .env.example .env.local
```

Add your key to `.env.local`, then run:

```bash
npm run generate
npm run dev
```

To process one company while refining the rubric:

```bash
npm run generate -- --company bitwarden
```

To reuse a previously downloaded source document:

```bash
npm run generate -- --company bitwarden --skip-fetch
```

Run `npm run generate -- --help` to list all company slugs and options.

Generated source documents in `data/raw/` and analyses in `data/analyzed/` are
gitignored. They stay on your machine unless you deliberately publish a built
site. Delete either directory at any time to start clean.

## Review before publishing

AI-generated legal summaries can be wrong even when their quotes are genuine.
The script checks that quotes occur in the source, but it cannot prove that a
verdict is legally complete or correctly interpreted. Review every
`concerning` finding against the linked source before sharing the output.

## Security and privacy

- `.env.local`, raw documents, generated JSON, build output, and logs are
  excluded from Git.
- The API key is read only by the local analysis process. Vite does not expose
  it because it does not use a `VITE_` prefix.
- Company URLs are defined in `scripts/rubric.js`; command-line input can only
  select a known company slug.
- `npm run public-check` scans every file Git would publish and rejects
  generated data, private environment files, and common secret formats.
- The production site is static and uses no analytics, cookies, remote fonts,
  or runtime API calls.
- Netlify headers apply a restrictive Content Security Policy and disable
  framing, MIME sniffing, and unnecessary browser capabilities.

Never paste an API key into an issue, commit, generated JSON file, or frontend
environment variable.

## Commands

- `npm run generate` — fetch and analyze all companies
- `npm run fetch` — fetch source documents only
- `npm run analyze` — analyze previously fetched documents
- `npm run dev` — start the local site
- `npm run public-check` — scan the prospective public files for leaks
- `npm run check` — run the publication check, lint, and build
- `npm run build` — create a static site in `dist/`

## License

The project code is available under the [MIT License](LICENSE). Downloaded
third-party terms remain subject to their respective owners' rights and are not
included in this repository.
