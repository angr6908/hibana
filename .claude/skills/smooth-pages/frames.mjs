// Record what a page shows, frame by frame, on a real Chrome.
//
//   node frames.mjs <url> [shotDir] [--reopen] [--width=1280] [--cpu=4] [--latency=100]
//                         [--before='<js run in the page before the measured visit>']
//
// Logs each change of what the page shows (navbar text, loading status, items, pictures drawn, main
// height, footer position), every layout shift and paint, on the page's own clock (ms since the
// navigation). With shotDir, saves every composited frame as f###-at<ms>ms.png on the same clock.
// --reopen visits once, closes the tab and measures a new tab: same cache and storage.
// Copy it into a scratch folder with playwright-core installed (the project has none); uses the installed Chrome.
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright-core'

const args = process.argv.slice(2)
const option = name => args.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const [url, shotDir] = args.filter(a => !a.startsWith('--'))
const width = Number(option('width') ?? 1280)
const browser = await chromium.launch({ channel: 'chrome', headless: true })
const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: 'dark' })

await context.addInitScript(() => {
  const log = (window.__log = [])
  const note = msg => log.push(`${String(Math.round(performance.now())).padStart(5)}ms ${msg}`)
  new PerformanceObserver(list => {
    for (const e of list.getEntries()) {
      const moved = e.sources?.map(
        s => `${s.node?.nodeName}.${String(s.node?.className).slice(0, 30)} y${Math.round(s.previousRect.y)}→${Math.round(s.currentRect.y)}`,
      )
      note(`LAYOUT SHIFT ${e.value.toFixed(4)} ${moved?.join(' | ')}`)
    }
  }).observe({ type: 'layout-shift', buffered: true })
  new PerformanceObserver(list => list.getEntries().forEach(e => note(`PAINT ${e.name}`))).observe({ type: 'paint', buffered: true })
  let last = {}
  const tick = () => {
    const main = document.querySelector('main')
    const status = main?.querySelector('[role=status]')
    const imgs = main ? [...main.querySelectorAll('img')] : []
    const state = {
      nav: document.querySelector('header nav')?.innerText.replace(/\s+/g, ' ').trim(),
      status: status ? `${status.innerText.trim()} (${getComputedStyle(status).visibility})` : '-',
      items: main?.querySelectorAll('[data-item]').length ?? 0,
      pictures: `${imgs.filter(i => i.complete && i.naturalWidth).length}/${imgs.length} loaded`,
      mainHeight: Math.round(main?.getBoundingClientRect().height ?? 0),
      footerY: Math.round(document.querySelector('footer')?.getBoundingClientRect().top ?? 0),
    }
    for (const [k, v] of Object.entries(state)) if (last[k] !== v) note(`${k}: ${v}`)
    last = state
    if (performance.now() < 6000) requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
})

if (args.includes('--reopen') || option('before')) {
  const first = await context.newPage()
  await first.goto(url, { waitUntil: 'networkidle' })
  if (option('before')) {
    await first.evaluate(option('before'))
    await first.reload({ waitUntil: 'networkidle' })
  }
  await first.waitForTimeout(1000)
  await first.close()
}

const page = await context.newPage()
const cdp = await context.newCDPSession(page)
if (Number(option('cpu') ?? 1) > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(option('cpu')) })
if (option('latency'))
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: Number(option('latency')),
    downloadThroughput: -1,
    uploadThroughput: -1,
  })
const frames = []
if (shotDir) {
  mkdirSync(shotDir, { recursive: true })
  cdp.on('Page.screencastFrame', ({ data, sessionId, metadata }) => {
    frames.push({ data, at: metadata.timestamp })
    cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })
  await cdp.send('Page.startScreencast', { format: 'png' })
}
await page.goto(url, { waitUntil: 'networkidle' })
await page.waitForTimeout(2500)
console.log((await page.evaluate(() => window.__log)).join('\n'))
if (shotDir) {
  const origin = await page.evaluate(() => performance.timeOrigin)
  frames.forEach((f, i) => {
    const name = `f${String(i).padStart(3, '0')}-at${Math.round(f.at * 1000 - origin)}ms.png`
    writeFileSync(`${shotDir}/${name}`, Buffer.from(f.data, 'base64'))
  })
  console.log(`${frames.length} frames saved to ${shotDir}`)
}
await browser.close()
