import { catalogURL, measureKey } from '../src/comparison.js'
import { validProfile, units } from '../src/units.js'

const slug = /^[a-z0-9]+(-[a-z0-9]+)*$/
const positive = (n) => Number.isFinite(n) && n > 0
export function validateCatalog(data) {
  const invalid = () => {
    throw new Error('Invalid Atlas catalog format. Check the installed tool version.')
  }
  if (
    data?.version !== 1 ||
    !Array.isArray(data.catalog) ||
    !data.catalog.length ||
    !data.profiles ||
    typeof data.profiles !== 'object' ||
    Array.isArray(data.profiles)
  )
    invalid()
  const seen = new Set()
  for (const i of data.catalog) {
    if (
      !i ||
      !slug.test(i.id) ||
      seen.has(i.id) ||
      !i.name?.trim() ||
      !i.category?.trim() ||
      i.personal ||
      i.profile ||
      !i.source?.title?.trim() ||
      !(i.source.url === null || new URL(i.source.url).protocol === 'https:') ||
      !Array.isArray(i.measures) ||
      !i.measures.length ||
      (i.dims && (!Array.isArray(i.dims) || i.dims.length !== 3 || !i.dims.every(positive)))
    )
      invalid()
    seen.add(i.id)
    const keys = new Set()
    for (const m of i.measures) {
      if (
        !m?.label?.trim() ||
        !Number.isFinite(m.value) ||
        !Object.hasOwn(units, m.unit) ||
        !measureKey(m) ||
        keys.has(measureKey(m))
      )
        invalid()
      keys.add(measureKey(m))
    }
  }
  for (const [key, p] of Object.entries(data.profiles)) if (!slug.test(key) || !validProfile(p)) invalid()
  return data
}

// Always use the deployed snapshot. Never send query, personal or project data upstream.
export async function loadCatalog(request = fetch) {
  const response = await request(catalogURL, {
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(10000),
  })
  if (!response.ok) throw new Error('Atlas returned HTTP ' + response.status)
  return validateCatalog(await response.json())
}
