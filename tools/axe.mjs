// Usage: BASE_URL=http://localhost:3100 node tools/axe.mjs /,/method,/developers [light,dark]
// Prints serious and critical axe violations per route, theme and width. Exit code 1 if any.
import { chromium } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
const [, , routesArg = '/', modesArg = 'light,dark'] = process.argv
const base = process.env.BASE_URL ?? 'http://localhost:3000'
const browser = await chromium.launch()
let bad = 0
for (const vp of [{ name: 'desktop', width: 1280, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
  for (const mode of modesArg.split(',')) {
    const ctx = await browser.newContext({ viewport: vp, reducedMotion: 'reduce' })
    await ctx.addInitScript((m) => localStorage.setItem('theme', m), mode)
    const page = await ctx.newPage()
    for (const r of routesArg.split(',')) {
      await page.goto(base + r, { waitUntil: 'networkidle' })
      await page.waitForTimeout(300)
      const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      const hits = res.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
      console.log(`${hits.length ? 'FAIL' : 'ok  '} ${r} ${mode} ${vp.name}: ${hits.length} serious/critical, ${res.violations.length} total`)
      for (const v of hits) {
        bad++
        console.log(`   - ${v.id} (${v.impact}): ${v.help}`)
        for (const n of v.nodes.slice(0, 3)) console.log(`       ${n.target.join(' ')}  ${(n.failureSummary || '').split('\n')[1] || ''}`)
      }
    }
    await ctx.close()
  }
}
await browser.close()
process.exit(bad ? 1 : 0)
