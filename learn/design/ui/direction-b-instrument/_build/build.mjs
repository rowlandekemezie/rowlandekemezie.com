// Builds every mockup: node _build/build.mjs [name...]
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { L, gd } from './optim.mjs'
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const only = process.argv.slice(2)
const pages = {
  lesson: async () => (await import('./lesson.mjs')).lessonOpen(),
  landing: async () => (await import('./landing.mjs')).landingPage(),
  map: async () => (await import('./map.mjs')).mapPage(),
  'lesson-end': async () => (await import('./lesson.mjs')).lessonEnd({ L, gd }),
  today: async () => (await import('./app.mjs')).todayPage(),
  track: async () => (await import('./app.mjs')).trackPage(),
  review: async () => (await import('./app.mjs')).reviewPage(),
  exam: async () => (await import('./app.mjs')).examPage(),
  progress: async () => (await import('./app.mjs')).progressPage(),
}
for (const [name, fn] of Object.entries(pages)) {
  if (only.length && !only.includes(name)) continue
  try { const html = await fn(); fs.writeFileSync(path.join(out, name + '.html'), html); console.log('wrote', name + '.html', (html.length / 1024).toFixed(0) + ' KB') }
  catch (e) { console.error(name, e); process.exitCode = 1 }
}
