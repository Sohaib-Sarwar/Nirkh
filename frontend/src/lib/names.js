import logos from '../data/logos.json'

/* What PSX's index codes stand for. The feed only carries the code. */
const INDEX_NAMES = {
  KSE100: ['KSE 100', 'The benchmark index'],
  KSE100PR: ['KSE 100 PR', 'KSE 100, price return'],
  ALLSHR: ['All Share', 'Every eligible company'],
  KSE30: ['KSE 30', '30 most liquid companies'],
  KMI30: ['KMI 30', 'Meezan, Shariah compliant'],
  BKTI: ['BKTI', 'Banks, tradable'],
  OGTI: ['OGTI', 'Oil and gas, tradable'],
  KMIALLSHR: ['KMI All Share', 'All Shariah compliant'],
  PSXDIV20: ['Dividend 20', 'Top dividend payers'],
  UPP9: ['UPP 9', 'UBL Pakistan Enterprise'],
  NITPGI: ['NITPGI', 'NIT Pakistan Gateway'],
  NBPPGI: ['NBPPGI', 'NBP Pakistan Growth'],
  MZNPI: ['MZNPI', 'Meezan Pakistan'],
  JSMFI: ['JSMFI', 'JS Momentum Factor'],
  ACI: ['ACI', 'Alfalah Consumer'],
  JSGBKTI: ['JSGBKTI', 'JS Global Banking'],
  HBLTTI: ['HBLTTI', 'HBL Total Treasury'],
  MII30: ['MII 30', 'Mahaana Islamic'],
}

/**
 * PSX sometimes prints a timestamp inside the name ("HBLTTI (23-12-2026
 * 18:30:00)"). Split it off: it is a date, not part of what the index is called.
 */
export function indexInfo(raw) {
  const code = String(raw || '').split(/[\s(]/)[0].toUpperCase()
  const stamp = /\((\d{2})-(\d{2})-(\d{4})/.exec(raw || '')
  const [name, about] = INDEX_NAMES[code] || [code, 'PSX index']
  return { code, name, about, asOf: stamp ? `${stamp[3]}-${stamp[2]}-${stamp[1]}` : null }
}

const stockFiles = new Map(
  Object.entries(logos.stocks).flatMap(([ext, symbols]) => symbols.map((s) => [s, `${s}.${ext}`]))
)
const base = import.meta.env.BASE_URL || '/'

export const stockLogo = (symbol) =>
  stockFiles.has(symbol) ? `${base}logos/stocks/${encodeURIComponent(stockFiles.get(symbol))}` : null

export const amcLogo = (amc) => (logos.amcs[amc] ? `${base}logos/amc/${logos.amcs[amc]}.webp` : null)

/** "Al Meezan Investment Management Limited" → "Al Meezan". */
export function amcShort(name) {
  if (/^National Investment Trust/.test(name || '')) return 'NIT'
  if (/^Pak-Qatar Family/.test(name || '')) return 'Pak-Qatar Family'
  return String(name || '')
    .replace(/^AL /, 'Al ')
    .replace(/\b(Company|Limited|Ltd\.?)\b/gi, '')
    .replace(/\b(Asset Management|Investment Management|Fund Management|Fund Managers|Investment Advisors|Investments?|Wealth|Assurance|Insurance)\b\s*/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Menu options for one field of a list, with how many rows each would leave.
 * The current choice stays listed at zero, so switching lists never strands it.
 */
export function withCounts(rows, field, everything, current, label = (name) => name) {
  const counts = new Map(current ? [[current, 0]] : [])
  rows.forEach((row) => row[field] && counts.set(row[field], (counts.get(row[field]) || 0) + 1))
  return [
    { value: '', label: everything, count: rows.length },
    ...[...counts].sort(([a], [b]) => a.localeCompare(b)).map(([name, count]) => ({ value: name, label: label(name), count })),
  ]
}
