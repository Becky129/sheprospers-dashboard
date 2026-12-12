const { chromium } = require('playwright');
(async()=>{const [h,o]=process.argv.slice(2);const b=await chromium.launch();const p=await b.newPage();
await p.goto('file://'+h);await p.pdf({path:o,preferCSSPageSize:true,printBackground:true});await b.close();})();
