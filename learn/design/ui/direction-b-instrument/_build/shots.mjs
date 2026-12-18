// Screenshots: node _build/shots.mjs [name...] [--wide-only] ; writes shots/<name>-<width>-<theme>.png
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const names = args.filter(a => !a.startsWith('--'))
const all = ['landing', 'today', 'map', 'track', 'lesson', 'lesson-end', 'review', 'exam', 'progress']
const phone = new Set(['lesson', 'review', 'today', 'map'])
const list = names.length ? names : all
const themes = args.includes('--dark') ? ['dark'] : args.includes('--light') ? ['light'] : ['dark', 'light']
const b = await chromium.launch()
for (const n of list) for (const theme of themes) for (const w of [1440, 375]) {
  if (w === 375 && !phone.has(n)) continue
  if (w === 375 && args.includes('--wide-only')) continue
  const ctx = await b.newContext({ viewport: { width: w, height: w === 375 ? 812 : 900 }, deviceScaleFactor: 2, colorScheme: theme, reducedMotion: 'reduce' })
  const p = await ctx.newPage()
  await p.goto('file://' + path.join(dir, n + '.html'))
  await p.evaluate(() => document.fonts.ready)
  await p.addStyleTag({ content: '.statusbar,.tabbar{position:static !important}' })
  await p.waitForTimeout(250)
  const file = path.join(dir, 'shots', `${n}-${w}-${theme}.png`)
  await p.screenshot({ path: file, fullPage: true })
  console.log('shot', path.basename(file))
  await ctx.close()
}
await b.close()
