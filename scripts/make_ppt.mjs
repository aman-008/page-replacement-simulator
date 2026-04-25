import fs from 'node:fs'
import path from 'node:path'
import PptxGenJS from 'pptxgenjs'

const outPath = path.resolve(process.cwd(), 'Page-Replacement-Simulator.pptx')

function addTitle(slide, title, subtitle) {
  slide.addText(title, {
    x: 0.6,
    y: 1.0,
    w: 12.1,
    h: 0.8,
    fontFace: 'Aptos Display',
    fontSize: 44,
    bold: true,
    color: '0B1220',
  })
  if (subtitle) {
    slide.addText(subtitle, {
      x: 0.65,
      y: 1.95,
      w: 12.1,
      h: 1.2,
      fontFace: 'Aptos',
      fontSize: 20,
      color: '334155',
    })
  }
}

function addHeader(slide, title) {
  slide.addText(title, {
    x: 0.6,
    y: 0.4,
    w: 12.1,
    h: 0.6,
    fontFace: 'Aptos Display',
    fontSize: 30,
    bold: true,
    color: '0B1220',
  })
  slide.addShape(pptx.ShapeType.line, {
    x: 0.6,
    y: 1.15,
    w: 12.1,
    h: 0,
    line: { color: 'CBD5E1', width: 1 },
  })
}

function addBullets(slide, bullets, opts = {}) {
  const { x = 0.9, y = 1.5, w = 11.6, h = 5.4 } = opts
  slide.addText(
    bullets.map((t) => ({ text: t, options: { bullet: { indent: 18 } } })),
    {
      x,
      y,
      w,
      h,
      fontFace: 'Aptos',
      fontSize: 20,
      color: '0F172A',
      paraSpaceAfter: 10,
    },
  )
}

const pptx = new PptxGenJS()
pptx.author = 'Page Replacement Simulator'
pptx.layout = 'LAYOUT_WIDE'

// Theme-like defaults
pptx.theme = {
  headFontFace: 'Aptos Display',
  bodyFontFace: 'Aptos',
  lang: 'en-US',
}

// Slide 1: Title
{
  const slide = pptx.addSlide()
  slide.background = { color: 'F8FAFC' }
  slide.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 0.8,
    w: 12.1,
    h: 5.9,
    fill: { color: 'FFFFFF' },
    line: { color: 'E2E8F0', width: 1 },
    radius: 14,
  })
  addTitle(
    slide,
    'Page Replacement Algorithm Simulator',
    'An interactive OS learning tool to visualize FIFO, LRU, and Optimal page replacement\nwith step-by-step simulation, timeline visualization, and performance metrics.',
  )
  slide.addText('Tech: React + TypeScript (Vite)', {
    x: 0.7,
    y: 6.3,
    w: 12.1,
    h: 0.4,
    fontFace: 'Aptos',
    fontSize: 14,
    color: '475569',
  })
}

// Slide 2: Problem statement
{
  const slide = pptx.addSlide()
  slide.background = { color: 'FFFFFF' }
  addHeader(slide, 'Problem Statement')
  addBullets(slide, [
    'In Operating Systems, a page fault occurs when a process references a page not currently in memory.',
    'When frames are full, the OS must choose a victim page to replace.',
    'Different algorithms produce different numbers of faults depending on the reference string and frame count.',
    'Goal: provide an interactive simulator to understand algorithm behavior and efficiency.',
  ])
}

// Slide 3: Algorithms overview
{
  const slide = pptx.addSlide()
  slide.background = { color: 'FFFFFF' }
  addHeader(slide, 'Algorithms Implemented')
  addBullets(slide, [
    'FIFO (First-In First-Out): evict the page that has been in memory the longest.',
    'LRU (Least Recently Used): evict the page that was used least recently in the past.',
    'Optimal: evict the page whose next use is farthest in the future (theoretical minimum faults).',
  ])
  slide.addText('Note: Optimal is not implementable in a real OS (requires future knowledge), but is used as a benchmark.', {
    x: 0.9,
    y: 5.9,
    w: 11.6,
    h: 0.8,
    fontFace: 'Aptos',
    fontSize: 14,
    color: '475569',
  })
}

// Slide 4: What the simulator shows
{
  const slide = pptx.addSlide()
  slide.background = { color: 'FFFFFF' }
  addHeader(slide, 'What the Simulator Provides')
  addBullets(slide, [
    'Step-by-step simulation: hit/fault, inserted/evicted page, and current frame contents.',
    'Timeline visualization (frames × time) to understand changes across the full run.',
    'Autoplay with speed control to animate the algorithm execution.',
    'Per-step “Why?” explanations describing eviction decisions.',
    'Metrics: faults, hits, hit rate, fault rate; plus comparison across algorithms.',
  ])
}

// Slide 5: Demo flow
{
  const slide = pptx.addSlide()
  slide.background = { color: 'FFFFFF' }
  addHeader(slide, 'Demo Walkthrough (How to Use)')
  addBullets(slide, [
    'Log in / sign up to access the simulator (demo auth stored in browser).',
    'Enter number of frames (1–10) and the reference string (e.g., 7 0 1 2 0 3 …).',
    'Choose algorithm: FIFO, LRU, or Optimal.',
    'Move through steps using slider, Prev/Next, or Play/Pause.',
    'Read metrics and compare the three algorithms for the same inputs.',
  ])
}

// Slide 6: Metrics definition
{
  const slide = pptx.addSlide()
  slide.background = { color: 'FFFFFF' }
  addHeader(slide, 'Metrics Explained')
  addBullets(slide, [
    'Hit: requested page is already in a frame.',
    'Fault: requested page is not in memory → must be loaded (may evict a victim).',
    'Page Fault Count: total faults (lower is better).',
    'Hit Rate = hits / total requests; Fault Rate = faults / total requests.',
  ])
}

// Slide 7: Architecture
{
  const slide = pptx.addSlide()
  slide.background = { color: 'FFFFFF' }
  addHeader(slide, 'Architecture (High Level)')
  addBullets(slide, [
    'Frontend: React + TypeScript (Vite).',
    'Simulation engine: generates a step list (frame snapshots, hit/fault, evictions, notes) and computes metrics.',
    'UI: controls (frames/reference/algorithm), step view, timeline grid, autoplay, metrics comparison.',
    'Auth: simple localStorage-based demo login/signup + protected route.',
  ])
}

// Slide 8: Deployment
{
  const slide = pptx.addSlide()
  slide.background = { color: 'FFFFFF' }
  addHeader(slide, 'Deployment')
  addBullets(slide, [
    'Build: npm run build → outputs static files into dist/.',
    'Deploy to static hosting (Vercel / Netlify / GitHub Pages).',
    'SPA routing requires a “rewrite to index.html” rule so /login and /signup work on refresh.',
  ])
}

// Slide 9: Limitations + future work
{
  const slide = pptx.addSlide()
  slide.background = { color: 'FFFFFF' }
  addHeader(slide, 'Limitations & Future Enhancements')
  addBullets(slide, [
    'Demo auth is local to the browser (localStorage) and not production-secure.',
    'Add more algorithms: Clock (Second Chance), LFU, Random.',
    'Add graphs: faults vs frames (Belady’s anomaly demonstration).',
    'Add export/share: CSV/JSON export and sharable links.',
    'Optional: integrate real authentication (OAuth/Google sign-in) and backend persistence.',
  ])
}

// Slide 10: Q&A
{
  const slide = pptx.addSlide()
  slide.background = { color: 'F8FAFC' }
  slide.addShape(pptx.ShapeType.roundRect, {
    x: 0.6,
    y: 1.2,
    w: 12.1,
    h: 4.8,
    fill: { color: 'FFFFFF' },
    line: { color: 'E2E8F0', width: 1 },
    radius: 14,
  })
  addTitle(slide, 'Q & A', 'Thank you!')
}

// Write file
await pptx.writeFile({ fileName: outPath })

// Sanity check the file exists and is not empty.
const st = fs.statSync(outPath)
if (st.size < 10_000) {
  throw new Error(`Generated PPT seems too small (${st.size} bytes): ${outPath}`)
}

console.log(`Wrote ${outPath} (${st.size} bytes)`)

