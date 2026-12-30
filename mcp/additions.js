import {
  closeSync,
  lstatSync,
  openSync,
  readFileSync,
  realpathSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { validateCatalog } from './catalog.js'

// Reviewed suggestions only. The live catalog is always searched first.
// Keep the published source, model or pose and any calculated values together.
export const additions = [
  {
    id: 'olympic-pool',
    name: 'Olympic swimming pool',
    aliases: ['competition pool', 'Olympic pool', 'swimming pool', 'London Aquatics Centre'],
    category: 'Sports',
    description:
      'One length of the London competition pool is 50 m. A swim to the far end and back is 100 m.',
    shape: 'box',
    color: '#367b91',
    dims: [50000, 25000, 3000],
    measures: [
      { label: 'Length', value: 50, unit: 'm' },
      { label: 'Width', value: 25, unit: 'm' },
      { label: 'Water depth', value: 3, unit: 'm' },
      { label: 'Surface area', value: 1250, unit: 'm²' },
      { label: 'Estimated water volume', value: 3750, unit: 'm³' },
    ],
    source: {
      title: 'Queen Elizabeth Olympic Park · London Aquatics Centre, competition pool',
      url: 'https://www.queenelizabetholympicpark.co.uk/venues/london-aquatics-centre',
    },
    note: 'This particular pool has a movable floor. The rectangular model uses the full listed depth. Multiply 50 m by 25 m for the surface area and by 3 m for an approximate volume.',
  },
  {
    id: 'corolla-hatchback',
    name: 'Toyota Corolla hatchback',
    aliases: ['Corolla', 'compact car', 'Toyota hatchback'],
    category: 'Everyday',
    description: 'Picture the distance between the front and rear bumpers of a parked compact car.',
    shape: 'box',
    color: '#52677d',
    dims: [4370, 1790, 1435],
    measures: [
      { label: 'Length', value: 4370, unit: 'mm' },
      { label: 'Width', value: 1790, unit: 'mm' },
      { label: 'Height', value: 1435, unit: 'mm' },
      { label: 'Minimum kerb mass', value: 1295, unit: 'kg' },
    ],
    source: {
      title: 'Toyota UK · Corolla, exterior dimensions and weights, pp. 23–24',
      url: 'https://media.toyota.co.uk/wp-content/uploads/sites/5/pdf/230120M-Corolla-Press-Pack.pdf#page=23',
    },
    note: 'The model shows the outer box. Toyota lists a kerb mass of 1,295 to 1,400 kg for the 1.8 hybrid hatchback in this specification. The comparison uses the lower end.',
  },
  {
    id: 'dining-table',
    name: 'Dining table',
    category: 'Everyday',
    aliases: ['NORDVIKEN', 'dinner table', 'kitchen table'],
    description:
      'Picture a dining table with its extension leaves tucked away. The short side is just under a metre.',
    shape: 'box',
    color: '#8a6148',
    dims: [1520, 950, 750],
    measures: [
      { label: 'Length', value: 152, unit: 'cm' },
      { label: 'Width', value: 95, unit: 'cm' },
      { label: 'Height', value: 75, unit: 'cm' },
      { label: 'Tabletop area', value: 1.444, unit: 'm²' },
    ],
    source: {
      title: 'IKEA · NORDVIKEN extendable table, 203.687.14, measurements',
      url: 'https://www.ikea.com/gb/en/p/nordviken-extendable-table-black-20368714/',
    },
    note: 'The rectangular model encloses the legs. The top measures 1.52 m by 0.95 m when closed. Adding the leaves increases the length to 2.23 m.',
  },
  {
    id: 'storage-bin',
    name: 'Plastic storage bin',
    aliases: ['SAMLA', 'storage bin', 'storage tote', 'storage box'],
    category: 'Everyday',
    description: 'It would take 45 litres of water to fill this clear storage bin to its rated capacity.',
    shape: 'box',
    color: '#5e8f91',
    dims: [560, 390, 280],
    measures: [
      { label: 'Capacity', value: 45, unit: 'L' },
      { label: 'Width', value: 56, unit: 'cm' },
      { label: 'Depth', value: 39, unit: 'cm' },
      { label: 'Height', value: 28, unit: 'cm' },
    ],
    source: {
      title: 'IKEA · SAMLA box, 301.029.74, measurements',
      url: 'https://www.ikea.com/gb/en/p/samla-box-transparent-30102974/',
    },
    note: 'The box is shown without a lid. The model uses outer dimensions. The tapered sides reduce its capacity inside.',
  },
  {
    id: 'rice-bag',
    name: 'Bag of rice',
    aliases: ['rice bag', 'bag of basmati rice', 'Tilda Pure Basmati Rice', 'sack of rice'],
    category: 'Everyday',
    description: 'A large grocery bag of dry rice has the same mass as twenty 500 g packets.',
    measures: [{ label: 'Net mass', value: 10, unit: 'kg' }],
    source: {
      title: 'Tilda · Pure Basmati Rice, 10 kg pack',
      url: 'https://www.tilda.com/products/pure-basmati-rice-10kg/',
    },
    note: 'The labelled mass covers the uncooked rice alone. The empty bag adds a little extra mass.',
  },
  {
    id: 'measuring-teaspoon',
    name: 'Measuring teaspoon',
    aliases: ['teaspoon', 'small measuring spoon'],
    category: 'Everyday',
    description: 'One level kitchen measuring teaspoon holds about 5 mL.',
    measures: [{ label: 'Capacity', value: 5, unit: 'mL' }],
    source: {
      title: 'NIST · Metric Kitchen, cooking measurement equivalencies',
      url: 'https://www.nist.gov/pml/owm/metric-si/metric-kitchen/metric-kitchen-cooking-measurement-equivalencies',
    },
    note: 'NIST rounds this equivalence for cooking. Ordinary eating spoons vary in size.',
  },
]

function names(item) {
  return [item.id, item.name, ...(item.aliases || [])]
    .filter(Boolean)
    .map((s) =>
      s
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim(),
    )
    .filter(Boolean)
}

// Flag likely alternate spellings and variants for review. One similar
// measurement alone is never evidence that two objects are the same.
export function duplicates(candidate, catalog) {
  const keys = names(candidate)
  const box = candidate.dims?.toSorted().join(',')
  return catalog
    .filter((item) => {
      if (box && item.dims?.toSorted().join(',') === box) return true
      return names(item).some((name) =>
        keys.some((key) => name === key || (key.length > 4 && (' ' + name + ' ').includes(' ' + key + ' '))),
      )
    })
    .map((item) => item.id)
}

// Only the caller's fixed Atlas checkout is writable. No subject text or
// user-provided URLs, paths or measurements ever enter the public entry.
export function stageReference(id, catalog, authorized, root) {
  if (authorized !== true) return { status: 'authorization_required' }
  const entry = additions.find((item) => item.id === id)
  if (!entry) return { status: 'unknown_reference' }
  if (!Array.isArray(catalog) || !catalog.length || !catalog.every((i) => i?.id && i?.name))
    return { status: 'lookup_failed' }
  let temp
  try {
    const file = join(realpathSync(root), 'src', 'catalog.json')
    const stat = lstatSync(file)
    if (!stat.isFile() || realpathSync(file) !== file) return { status: 'staging_failed' }
    const before = readFileSync(file, 'utf8')
    const local = JSON.parse(before)
    validateCatalog({ version: 1, catalog: local, profiles: {} })
    const ids = [...new Set([...duplicates(entry, catalog), ...duplicates(entry, local)])]
    if (ids.length) return { status: 'duplicate', ids }
    const block = JSON.stringify(entry, null, 2).replace(/^/gm, '  ')
    const after = before.replace(/\s*\](\s*)$/, (_, tail) => ',\n' + block + '\n]' + tail)
    // Serialize concurrent additions and avoid overwriting an intervening edit.
    const pending = file + '.atlas-pending'
    const fd = openSync(pending, 'wx', stat.mode)
    temp = pending
    try {
      writeFileSync(fd, after)
    } finally {
      closeSync(fd)
    }
    if (readFileSync(file, 'utf8') !== before) return { status: 'staging_failed' }
    renameSync(temp, file)
    temp = undefined
    return {
      status: 'staged',
      id,
      nextSteps:
        'Review src/catalog.json and run the tests and build. Publish only with authorization. After deployment, rerun compare_measurement against the live catalog.',
    }
  } catch {
    return { status: 'staging_failed' }
  } finally {
    if (temp) rmSync(temp, { force: true })
  }
}
