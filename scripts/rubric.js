export const VERDICTS = ['favorable', 'standard', 'concerning', 'not_addressed']

export const CONFIDENCE_LEVELS = ['high', 'medium', 'low']

export const DIMENSIONS = [
  {
    key: 'arbitration',
    label: 'Arbitration & class action waiver',
    shortLabel: 'Arbitration',
    question: 'Must the user arbitrate disputes or waive class actions? Can they opt out, and how?',
  },
  {
    key: 'data_sharing',
    label: 'Data sharing with third parties',
    shortLabel: 'Data sharing',
    question: 'Is personal data sold, shared for advertising, or disclosed only to service providers and processors?',
  },
  {
    key: 'content_licensing',
    label: 'Content licensing',
    shortLabel: 'Content license',
    question: 'What rights does the company claim over content the user stores or submits?',
  },
  {
    key: 'unilateral_changes',
    label: 'Unilateral changes',
    shortLabel: 'Term changes',
    question: 'Can the company change the terms without notice, and does continued use count as consent?',
  },
  {
    key: 'auto_renewal',
    label: 'Auto-renewal & cancellation',
    shortLabel: 'Renewal',
    question: 'How do subscriptions renew, what is the refund policy, and how difficult is cancellation?',
  },
  {
    key: 'data_retention',
    label: 'Data retention after deletion',
    shortLabel: 'Data retention',
    question: 'What data survives account deletion, for what reasons, and for how long?',
  },
  {
    key: 'jurisdiction',
    label: 'Jurisdiction & governing law',
    shortLabel: 'Jurisdiction',
    question: 'Which law governs and where must disputes be brought?',
  },
]

export const COMPANIES = {
  bitwarden: {
    name: 'Bitwarden',
    document_url: 'https://bitwarden.com/terms/',
  },
  '1password': {
    name: '1Password',
    document_url: 'https://1password.com/legal/terms-of-service',
  },
  lastpass: {
    name: 'LastPass',
    document_url: 'https://www.lastpass.com/legal-center/terms-of-service/personal',
  },
  dashlane: {
    name: 'Dashlane',
    document_url: 'https://www.dashlane.com/terms',
  },
  nordpass: {
    name: 'NordPass',
    document_url: 'https://nordpass.com/terms-of-service/',
    source_urls: [
      'https://r.jina.ai/https://my.nordaccount.com/legal/terms-of-service/',
      'https://r.jina.ai/https://my.nordaccount.com/legal/terms-of-service/nordpass/',
      'https://r.jina.ai/https://my.nordaccount.com/legal/terms-of-service/subscription/',
    ],
  },
  protonpass: {
    name: 'Proton Pass',
    document_url: 'https://proton.me/legal/terms',
  },
}

const verdictDefinitions = `
- favorable: Unusually protective of the user for this dimension, such as a meaningful opt-out, narrow company rights, clear notice, easy cancellation, or strong deletion commitment.
- standard: Common industry language that creates obligations or company discretion but is neither notably protective nor unusually burdensome.
- concerning: Materially restricts user rights, grants unusually broad discretion, creates meaningful cancellation or refund friction, permits broad data/content use, or otherwise deserves special attention.
- not_addressed: The provided document does not contain enough explicit language to answer the dimension. Use this instead of inferring, guessing, or relying on outside knowledge.
`.trim()

const calibration = `
- arbitration: A mandatory arbitration requirement or class-action waiver without a clearly described, practical opt-out is concerning. A clear opt-out is favorable. Ordinary governing-law or informal-dispute language alone is standard.
- data_sharing: Sharing only with processors for service delivery, payment, or legal compliance is standard. An explicit no-sale/no-advertising commitment with narrow processor sharing is favorable. Sale, targeted-advertising sharing, or unrelated broad disclosure is concerning.
- content_licensing: User ownership plus a narrow service-delivery license is favorable. A broader license still tied to operating the service is standard. A perpetual, irrevocable, promotional, or unrelated-use license is concerning.
- unilateral_changes: Advance notice for material changes is favorable when meaningful. Notice paired with continued-use acceptance is standard. Immediate changes without notice or unusually broad sole discretion are concerning.
- auto_renewal: Easy cancellation plus a meaningful refund right is favorable. Ordinary auto-renewal with accessible cancellation and limited refunds is standard. Hidden renewal, long advance cancellation deadlines, or material cancellation friction is concerning.
- data_retention: A clear deletion commitment with only narrow legal exceptions is favorable. Limited backup/legal retention is standard. Indefinite or broadly discretionary retention is concerning.
- jurisdiction: A specified governing law and reasonable court venue is standard. Do not repeat arbitration concerns here.
`.trim()

export function buildPrompt(companyName, sourceText) {
  const rubric = DIMENSIONS.map(
    ({ key, label, question }) => `- ${key} — ${label}: ${question}`,
  ).join('\n')

  return `
You are performing a careful, neutral comparison of ${companyName}'s Terms of Service. Analyze only the source document enclosed below. Do not use outside knowledge.

Evaluate exactly these seven dimensions, once each and in this order:
${rubric}

Verdict definitions:
${verdictDefinitions}

Dimension-specific calibration:
${calibration}

Requirements:
1. Return exactly one finding for every listed dimension, using its exact key.
2. The explanation must be one plain-English sentence, factual and neutral.
3. The quote must be an exact, contiguous, verbatim excerpt copied from the source. Never paraphrase, fix punctuation, combine separate passages, or add ellipses inside the quote.
4. Every factual claim in the explanation must be directly supported by the quote. Keep the quote to the shortest contiguous passage that supports the entire explanation; do not mention a second policy detail unless that same passage supports it.
5. If the document does not explicitly address a dimension, return "not_addressed", an explanation saying so, an empty quote, and confidence "high".
6. Base the verdict only on the definitions above. Do not treat ordinary unfavorable contract language as "concerning" unless it is materially restrictive or unusually broad.
7. Confidence means confidence that the source supports the finding: "high", "medium", or "low".
8. Return JSON only. Do not include markdown fences or commentary.
9. For auto_renewal, evaluate paid subscription renewal, paid subscription cancellation, and refunds. Do not treat a general account-deletion option as subscription cancellation unless the source explicitly connects it to billing.

SOURCE DOCUMENT START
${sourceText}
SOURCE DOCUMENT END
`.trim()
}
