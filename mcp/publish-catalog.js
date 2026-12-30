import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { validateCatalog } from './catalog.js'
const json = (path) => JSON.parse(readFileSync(path, 'utf8'))
const profiles = Object.fromEntries(
  readdirSync('profiles')
    .filter((file) => file.endsWith('.json'))
    .map((file) => [file.slice(0, -5), json('profiles/' + file)]),
)
const snapshot = validateCatalog({ version: 1, catalog: json('src/catalog.json'), profiles })
writeFileSync('dist/atlas-v1.json', JSON.stringify(snapshot) + '\n')
