// Reads the résumé PDF in public/ and writes lib/resume.generated.json, which
// the /resume page and the homepage preview render. Runs before `npm run dev`
// and `npm run build`, or on its own with `npm run resume`.
//
// It reads structure from the PDF's typography (as produced by the LaTeX
// template): bold 12pt lines are section headings, bold lines start an entry,
// right-aligned italic text is the entry's date/place, "•" starts a bullet,
// "Label:" lines are key–value rows, and indented lines continue the previous
// one. Link targets come from the PDF's link annotations.
//
// If parsing fails or the result looks wrong, it keeps the previous JSON and
// warns (pass --strict to fail instead), so a bad PDF never breaks the site.

import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const PUBLIC = join(ROOT, 'public')
const OUT = join(ROOT, 'lib', 'resume.generated.json')
const strict = process.argv.includes('--strict')

const { getDocument } = await import(pathToFileURL(join(ROOT, 'node_modules/pdfjs-dist/legacy/build/pdf.mjs')).href)

/** the résumé is the PDF in public/ (the newest one, if there are several) */
function findPdf() {
  const pdfs = readdirSync(PUBLIC)
    .filter((f) => f.toLowerCase().endsWith('.pdf'))
    .map((f) => ({ f, t: statSync(join(PUBLIC, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t)
  if (!pdfs.length) throw new Error('no PDF found in public/')
  return pdfs[0].f
}

const clean = (s) => s.replace(/\s+/g, ' ').trim()

// join a wrapped line onto the one before it, undoing LaTeX hyphenation
// ("docu-" + "ments" → "documents")
const joinWrapped = (a, b) => (/[a-z]-$/.test(a) && /^[a-z]/.test(b) ? a.slice(0, -1) + b : `${a} ${b}`)

async function extract(file) {
  const data = new Uint8Array(readFileSync(join(PUBLIC, file)))
  const doc = await getDocument({ data, useSystemFonts: true, verbosity: 0 }).promise
  const items = []
  const links = []
  let width = 612
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n)
    width = page.view[2]
    const tc = await page.getTextContent()
    // font objects (and their real names) only exist once the page's operators are loaded
    await page.getOperatorList()
    const fontName = (id) => {
      try {
        return page.commonObjs.get(id)?.name ?? ''
      } catch {
        return ''
      }
    }
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue
      const name = fontName(it.fontName)
      items.push({
        page: n,
        text: it.str,
        x: it.transform[4],
        // later pages continue below earlier ones
        y: it.transform[5] - (n - 1) * 10000,
        w: it.width,
        size: Math.round(it.height * 10) / 10,
        bold: /BX|Bold|bold|Black|Heavy/.test(name),
        italic: /TI|SL|Italic|italic|Oblique/.test(name),
      })
    }
    for (const a of await page.getAnnotations()) {
      if (a.subtype === 'Link' && a.url) links.push(a.url)
    }
  }
  return { items, links: [...new Set(links)], width }
}

// pieces of one line touch when there was no space between them in the PDF
// (e.g. an italic word followed by a comma), so only add a space at real gaps
const joinParts = (parts) =>
  parts.reduce((s, p, i) => {
    if (i === 0) return p.text
    const prev = parts[i - 1]
    const gap = p.x - (prev.x + prev.w)
    return s + (gap > 1 && !s.endsWith(' ') && !p.text.startsWith(' ') ? ' ' : '') + p.text
  }, '')

/** group text items into lines, top to bottom, each line's pieces left to right */
function toLines(items) {
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x)
  const lines = []
  for (const it of sorted) {
    const line = lines.at(-1)
    if (line && Math.abs(line.y - it.y) < 1.5) line.parts.push(it)
    else lines.push({ y: it.y, parts: [it] })
  }
  for (const l of lines) {
    l.parts.sort((a, b) => a.x - b.x)
    l.x = l.parts[0].x
    l.size = Math.max(...l.parts.map((p) => p.size))
    l.text = clean(joinParts(l.parts))
  }
  return lines
}

function parse({ items, links, width }) {
  const lines = toLines(items)
  if (lines.length < 5) throw new Error('almost no text found — is the PDF a scanned image?')

  const bodySize = mode(lines.map((l) => l.size))
  const nameLine = lines.reduce((a, b) => (b.size > a.size ? b : a))
  const isHeading = (l) => l !== nameLine && l.size > bodySize + 1 && l.parts.every((p) => p.bold)
  const firstHeading = lines.findIndex(isHeading)
  if (firstHeading < 0) throw new Error('no section headings found (expected bold, larger text like "EXPERIENCE")')

  // ---- header: name, then contact lines split on ⋄ / | / •
  const header = lines.slice(lines.indexOf(nameLine) + 1, firstHeading)
  const bits = header.flatMap((l) => l.text.split(/\s*[⋄|•·]\s*/)).map(clean).filter(Boolean)
  const email = bits.find((b) => /\S+@\S+\.\S+/.test(b)) ?? null
  const isPhone = (b) => /^\+?[\d\s()-]{8,}$/.test(b)
  const isLinkish = (b) => /^(https?:\/\/)?[\w-]+(\.[\w-]+)+\/?\S*$/.test(b) && !b.includes('@')
  const location = bits.find((b) => b !== email && !isPhone(b) && !isLinkish(b)) ?? null
  // the annotation targets are the real URLs (the visible text can be mangled)
  const urls = links.filter((u) => /^https?:/.test(u))
  const headerLinks = urls.map((u) => ({ href: u, label: u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '') }))

  // ---- sections
  const sections = []
  let section = null
  let entry = null
  let last = null // the last bullet / row / paragraph, for wrapped continuation lines
  const indentOf = (l) => Math.round(l.x)
  const leftMargin = Math.min(...lines.slice(firstHeading).map(indentOf))

  const splitTitle = (text) => {
    const m = text.split(/\s+[—–]\s+/)
    return m.length > 1 ? { title: m[0], subtitle: m.slice(1).join(' — ') } : { title: text, subtitle: '' }
  }
  // "Gurugram, Haryana (Apr 2025 – Apr 2026)" → "Gurugram, Haryana · Apr 2025 – Apr 2026"
  const tidyMeta = (s) =>
    clean(s.replace(/^\((.*)\)$/, '$1').replace(/\s*\(([^)]*\d[^)]*)\)\s*$/, ' · $1').replace(/(\d)\(/g, '$1 ('))

  const target = () => entry ?? section

  for (const l of lines.slice(firstHeading)) {
    if (isHeading(l)) {
      section = { title: titleCase(l.text), entries: [], bullets: [], rows: [], notes: [] }
      sections.push(section)
      entry = null
      last = null
      continue
    }
    const [first] = l.parts
    const rightParts = l.parts.filter((p) => p.x > width * 0.5 && p.italic && p !== first)
    const leftText = clean(joinParts(l.parts.filter((p) => !rightParts.includes(p))))
    const meta = rightParts.length ? tidyMeta(joinParts(rightParts)) : ''

    // bullet: starts a new list item (in the current entry, or the section)
    if (/^[•●▪◦‣–-]$/.test(first.text.trim()) || /^[•●▪◦‣]\s/.test(l.text)) {
      const text = clean(l.text.replace(/^[•●▪◦‣–-]\s*/, ''))
      const list = target().bullets
      list.push(text)
      last = { list, i: list.length - 1 }
      continue
    }

    // a line that starts with bold text (and isn't a "Label:" row) starts an entry
    const boldLead = first.bold && !/:$/.test(first.text.trim())
    if (boldLead && indentOf(l) <= leftMargin + 2) {
      const boldText = clean(joinParts(l.parts.filter((p) => p.bold)))
      const rest = clean(leftText.slice(boldText.length)).replace(/^[—–-]\s*/, '')
      const t = splitTitle(boldText)
      entry = { title: t.title, subtitle: clean([t.subtitle, rest].filter(Boolean).join(' — ')), meta, bullets: [], rows: [], notes: [] }
      section.entries.push(entry)
      last = null
      continue
    }

    // "Label: value" rows (bold or italic label ending in a colon)
    if ((first.bold || first.italic) && /:$/.test(first.text.trim()) && l.parts.length > 1) {
      const label = clean(first.text).replace(/:$/, '')
      const value = clean(joinParts(l.parts.slice(1)))
      const rows = target().rows
      rows.push({ label, value })
      last = { rows, i: rows.length - 1 }
      continue
    }

    // indented or plain continuation of whatever came last
    if (last && (indentOf(l) > leftMargin + 2 || !first.bold)) {
      if (last.list && indentOf(l) > leftMargin + 2) {
        last.list[last.i] = joinWrapped(last.list[last.i], l.text)
        continue
      }
      if (last.rows && !first.italic) {
        last.rows[last.i].value = joinWrapped(last.rows[last.i].value, l.text)
        continue
      }
      if (last.notes) {
        last.notes[last.i] = joinWrapped(last.notes[last.i], l.text)
        continue
      }
    }

    // anything else is a free-standing note (e.g. "CGPA: 8.29")
    const notes = target().notes
    notes.push(l.text)
    last = { notes, i: notes.length - 1 }
  }

  return { name: titleCase(nameLine.text), email, location, links: headerLinks, sections }
}

function mode(nums) {
  const count = new Map()
  for (const n of nums) count.set(n, (count.get(n) ?? 0) + 1)
  return [...count.entries()].sort((a, b) => b[1] - a[1])[0][0]
}

// "ACHIEVEMENTS & INVOLVEMENT" → "Achievements & Involvement"; leaves mixed case alone
function titleCase(s) {
  if (s !== s.toUpperCase()) return s
  return s.toLowerCase().replace(/(^|[\s/&(-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())
}

function check(r) {
  const problems = []
  if (!r.name || r.name.length < 3) problems.push('no name found')
  if (r.sections.length < 2) problems.push(`only ${r.sections.length} section(s) found`)
  for (const s of r.sections) {
    if (!s.entries.length && !s.bullets.length && !s.rows.length && !s.notes.length) problems.push(`section "${s.title}" came out empty`)
  }
  return problems
}

try {
  const file = findPdf()
  const parsed = parse(await extract(file))
  const problems = check(parsed)
  if (problems.length) throw new Error(problems.join('; '))
  const out = { pdf: `/${file}`, ...parsed }
  const json = JSON.stringify(out, null, 2) + '\n'
  const before = existsSync(OUT) ? readFileSync(OUT, 'utf8') : ''
  if (json !== before) writeFileSync(OUT, json)
  const count = (k) => parsed.sections.reduce((n, s) => n + s[k].length + s.entries.reduce((m, e) => m + (e[k]?.length ?? 0), 0), 0)
  console.log(
    `résumé: ${json === before ? 'unchanged' : 'updated'} from public/${file} → ${relative(ROOT, OUT)} ` +
      `(${parsed.sections.map((s) => s.title).join(', ')}; ${count('bullets')} bullets)`,
  )
} catch (err) {
  const msg = `résumé: couldn't read the PDF — ${err.message}`
  if (strict || !existsSync(OUT)) {
    console.error(msg)
    process.exit(1)
  }
  console.warn(`⚠ ${msg}\n  keeping the previous version in ${relative(ROOT, OUT)}`)
}
