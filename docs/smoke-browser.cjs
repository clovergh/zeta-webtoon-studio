
const {chromium}=require(process.env.PW);
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
const ext=path.resolve(process.argv[2]), profile=path.join(ext,'..','profile');
const browser=await chromium.launchPersistentContext(profile,{executablePath:process.env.BIN,headless:true,args:['--load-extension='+ext,'--disable-extensions-except='+ext,'--no-first-run','--disable-gpu','--headless=new'],acceptDownloads:true,viewport:{width:1280,height:880}});
try {
 const worker=browser.serviceWorkers()[0]||await browser.waitForEvent('serviceworker',{timeout:12000});
 const page=await browser.newPage(), id=new URL(worker.url()).hostname;
 const logs=[];page.on('pageerror',err=>logs.push(err.message));
 await page.goto('chrome-extension://'+id+'/editor.html');
 await page.locator('#sample').click();
 await page.waitForFunction(()=>document.querySelectorAll('article').length===4);
 await page.locator('#title').fill('검증용 웹툰');
 await page.locator('article .line').nth(0).fill('순서도 맞아야 한다.');
 await page.locator('article .down').nth(0).click();
 const u='https://zeta-ai.io/ko/plots/ad0cb0c1-ed8f-4390-b089-d9495a34f782/profile';
 await page.locator('#plot').fill(u+'?probe=removed');
 // Upload an original PNG, re-encoded in the extension without a network call.
 await page.locator('article input[type=file]').nth(1).setInputFiles(path.join(ext,'icons','icon128.png'));
 await page.waitForFunction(()=>document.querySelectorAll('article .art')[1].value==='custom');
 const download=new Promise((res,rej)=>{page.waitForEvent('download',{timeout:5000}).then(res,rej);});
 await page.locator('#export').click();
 const result=await download;
 const out=path.join(ext,'..','render.html');await result.saveAs(out);
 const raw=fs.readFileSync(out,'utf8');
 assert.ok(raw.includes('검증용 웹툰'));assert.ok(raw.includes('data:image/webp;base64,'));
 assert.ok(raw.indexOf('그 배는 물에 떠 있지 않아')<raw.indexOf('순서도 맞아야 한다.'));
 assert.ok(raw.includes(u));assert.ok(!raw.includes('probe=removed'));
 await page.waitForFunction(async ()=> (await chrome.storage.local.get('episode-v1'))['episode-v1']?.scenes?.[1]?.art==='custom');
 await page.reload();
 await page.waitForFunction(()=>document.querySelectorAll('article').length===4);
 assert.equal(await page.locator('article .line').nth(1).inputValue(),'순서도 맞아야 한다.');
 const reader=await browser.newPage();
 await reader.goto(require('node:url').pathToFileURL(out).href);
 await reader.locator('figure.seen').first().waitFor();
 await reader.locator('figure').last().scrollIntoViewIfNeeded();
 await reader.locator('figure').last().evaluate(async el=>{for(let i=0;i<30&&!el.classList.contains('seen');i++)await new Promise(r=>setTimeout(r,50));if(!el.classList.contains('seen'))throw new Error('scroll reveal not observed');});
 assert.equal(await reader.locator('figure').count(),4);
 assert.equal(await reader.locator('.end a').getAttribute('href'),u);
 await reader.emulateMedia({reducedMotion:'reduce'});
 assert.equal(await reader.locator('figure').first().locator('p').evaluate(el=>getComputedStyle(el).animationName),'none');
 assert.deepEqual(logs,[]);
 console.log('PASS: MV3 load, 4-cuts sample, edit, reorder, PNG upload/WebP, HTML download, sanitized plot CTA, storage reload, scroll triggers, reduced motion.');
 try{
 const z=await browser.newPage();await z.goto(u,{waitUntil:'domcontentloaded',timeout:9000});
 console.log('Public plot only: '+new URL(z.url()).hostname+' / '+(await z.title()).slice(0,65));
 }catch(e){console.log('Public plot not checked: '+e.message.split('\n')[0]);}
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});

