# Security policy

## Reporting a vulnerability

Please report vulnerabilities privately through GitHub's security advisory
feature instead of opening a public issue. Do not include live API keys,
downloaded legal documents, or generated analysis in a report.

## Secrets

This project needs a Gemini API key only during local generation. Keep it in
`.env.local`; never use a `VITE_` prefix, which would expose it to browser code.

If a key is ever committed or posted publicly, revoke it in Google AI Studio
immediately. Removing it from the latest commit is not enough because Git
history retains prior versions.
