// node tools/looks.mjs [--style=id]: desktop and side-pane layouts of the real app
const { p, b, shot, calm } = await import('./play.mjs'); await shot('d'); await p.setViewportSize({ width: 860, height: 820 }); await calm(); await p.waitForTimeout(500); await shot('d2'); await b.close();
