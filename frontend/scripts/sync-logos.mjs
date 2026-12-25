/**
 * Copy company and fund-manager logos out of the Fintraxa app repo.
 *
 *   node scripts/sync-logos.mjs ../../fintraxa-app
 *
 * Only symbols PSX currently lists are copied, and the list of what exists is
 * written to src/data/logos.json, so the page never requests a logo that is
 * not there. Logos belong to their owners and are used to identify them.
 */
import { copyFileSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = join(dirname(fileURLToPath(import.meta.url)), '..')
const app = resolve(process.argv[2] || '../../fintraxa-app')
const sharp = createRequire(join(app, 'package.json'))('sharp')
const STOCKS_URL = 'https://sohaib-sarwar.github.io/Nirkh/api/psx/stocks.json'

const listed = (await (await fetch(STOCKS_URL)).json()).data.map((row) => row.symbol)
const files = new Map(
  readdirSync(join(app, 'public/stock-logos')).map((name) => [name.replace(/\.\w+$/, ''), name])
)

const out = join(here, 'public/logos')
for (const dir of ['stocks', 'amc']) {
  rmSync(join(out, dir), { recursive: true, force: true })
  mkdirSync(join(out, dir), { recursive: true })
}

const stocks = {}
for (const symbol of listed) {
  const file = files.get(symbol)
  if (!file) continue
  copyFileSync(join(app, 'public/stock-logos', file), join(out, 'stocks', file))
  const ext = file.split('.').pop()
  ;(stocks[ext] ||= []).push(symbol)
}

// Manager name as MUFAP writes it → artwork. A listed manager or its listed
// parent lends its own stock logo; the rest come from the managers' own files.
const art = (name) => join(app, 'public/landing/logos', `${name}.png`)
const share = (file) => join(app, 'public/stock-logos', file)
const AMCS = {
  'Alfalah Asset Management Limited': ['alfalah', art('alfalah-am')],
  'NBP Fund Management Limited': ['nbp', join(app, 'public/amc-logos/nbp.webp')],
  'Al Meezan Investment Management Limited': ['meezan', join(app, 'public/amc-logos/meezan.webp')],
  'HBL Asset Management Limited': ['hbl', art('hbl-am')],
  'ABL Asset Management Company Limited': ['abl', art('abl')],
  'MCB Investment Management Limited': ['mcb', join(app, 'public/amc-logos/mcb.webp')],
  'UBL Fund Managers Limited': ['ubl', art('ubl')],
  'Faysal Asset Management Limited': ['faysal', art('faysal')],
  'AL Habib Asset Management Limited': ['alhabib', art('alhabib')],
  'JS Investments Limited': ['js', share('JSIL.svg')],
  'Atlas Asset Management Limited': ['atlas', join(app, 'public/amc-logos/atlas.webp')],
  'National Investment Trust Limited': ['nit', share('NITGETF.svg')],
  'AKD Investment Management Limited': ['akd', art('akd')],
  'AWT Investments Limited': ['awt', art('awt')],
  'Lakson Investments Limited': ['lakson', art('lakson')],
  'EFU Life Assurance Limited': ['efu', share('EFUL.svg')],
  'IGI Life Insurance Limited': ['igi', share('IGIL.svg')],
  'Mahaana Wealth Limited': ['mahaana', art('mahaana')],
  '786 Investments Limited': ['786', art('786')],
}
const amcs = {}
for (const [name, [key, source]] of Object.entries(AMCS)) {
  await sharp(source, { density: 300 })
    .resize(160, 160, { fit: 'contain', background: '#ffffff' })
    .flatten({ background: '#ffffff' })
    .webp({ quality: 88 })
    .toFile(join(out, 'amc', `${key}.webp`))
  amcs[name] = key
}

mkdirSync(join(here, 'src/data'), { recursive: true })
writeFileSync(join(here, 'src/data/logos.json'), `${JSON.stringify({ stocks, amcs })}\n`)
console.log(`${Object.values(stocks).flat().length} of ${listed.length} stocks, ${Object.keys(amcs).length} fund managers`)
