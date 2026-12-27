// One screenshot of the interface in a style, with a building preview showing. node tools/chrome.mjs --style=id [--url=] [--out=]
import { p, b, act, errs } from './play.mjs';
await p.click('#t-hall'); await p.click('#kinds [data-k=chapel]'); await act('ui', 'hall', -3.6, 1.8, .6, false); if (errs.length) console.log([...new Set(errs)].filter(e => !/404/.test(e)).slice(0, 4).join('\n')); await b.close();
