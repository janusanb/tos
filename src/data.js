import { DIMENSIONS } from '../scripts/rubric.js'

const companyOrder = [
  'Bitwarden',
  '1Password',
  'LastPass',
  'Dashlane',
  'NordPass',
  'Proton Pass',
]

const modules = import.meta.glob('../data/analyzed/*.json', {
  eager: true,
  import: 'default',
})

export const companies = Object.values(modules).sort(
  (a, b) => companyOrder.indexOf(a.company) - companyOrder.indexOf(b.company),
)

export const dimensions = DIMENSIONS

export function findingFor(company, dimensionKey) {
  return company.findings.find(({ dimension }) => dimension === dimensionKey)
}
