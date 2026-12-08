const assert = require('node:assert/strict');
const {chromium} = require('playwright');

(async () => {
  const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome',headless:true});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
    const errors=[];page.on('pageerror',error=>errors.push(error.message));
    await page.goto(process.env.GRID_STUDIO_URL || 'http://localhost:18477/component/configuration/mobileDesign/template4.html');
    await page.waitForFunction(() => typeof window.grid?.Grid === 'function');
    const cases=await page.evaluate(()=>{
      const check=(condition,message)=>{if(!condition)throw new Error(message);};
      let cases=0;
      for(const process of ['client','server','mix']) for(const view of ['table','mobile']) for(const direction of ['rtl','ltr']) {
        for(const kind of ['default','true','false','image','callback']) {
          const host=document.createElement('div');document.body.append(host);
          const events=[];let loaderCalls=0;
          const loader=kind==='callback'?()=>{loaderCalls++;return '<strong data-custom-loader>Custom loading</strong>';}
            :kind==='image'?'/basisicon.ico':kind==='false'?false:true;
          const instance=new window.grid.Grid(host,{
            culture:{deviceId:1,template:'template4',labels:{}},process,filter:'row',paging:[2],rowNumber:'',direction,refresh:true,
            ProcessActionType:{search:'server',sort:'server',paging:'server'},
            columns:{name:{title:'Name'}},presentation:{view},...(kind==='default'?{}:{loader}),
          },data=>events.push(data),()=>{});
          const rows=[{name:'Alpha'},{name:'Beta'},{name:'Gamma'}];
          instance.setSource(rows,{from:0,total:3});
          const visible=node=>!!node?.getClientRects().length;
          if(view==='mobile') {
            const toolbar=host.querySelector('.preview-toolbar');
            const {paddingBlockStart,paddingBlockEnd}=getComputedStyle(toolbar);
            check(paddingBlockStart==='12px'&&paddingBlockEnd==='12px','A mobile toolbar at the top edge needs equal vertical insets');
          }
          const overlay=host.querySelector('.grid-loading-overlay');
          check(!visible(overlay),'Initial source must not leave loading visible');
          const contents=host.querySelector('.grid-data-content')||host.querySelector('.table-wrap,.mobile-rows');
          const before=contents.textContent;
          host.querySelector('.refresh-button').click();
          check(events.length===1,'Refresh must emit once');
          check(visible(overlay)===(kind!=='false'),`${process}/${view}/${direction}/${kind}: pending refresh loader`);
          check(contents.textContent===before,'Loading must preserve current rows');
          if(kind!=='false') {
            check(contents.getAttribute('aria-busy')==='true','Busy state');
            check(!contents.hasAttribute('inert'),'Loading must not interrupt server-filter typing');
            check(Number(getComputedStyle(contents).opacity)<1,'Rows must be dimmed');
            check(overlay.getAttribute('role')==='status','Accessible loading status');
            check(host.querySelector('.grid-loading-message').textContent===(direction==='ltr'?'Loading...':'در حال بارگذاری...'),'Localized loading status');
            if(kind==='image')check(overlay.querySelector('img')?.getAttribute('src')==='/basisicon.ico','Custom image URL');
            if(kind==='callback')check(loaderCalls===1&&overlay.querySelector('[data-custom-loader]'),'Trusted loader callback HTML');
            instance.materialTemplate.updatePresentation({view:view==='table'?'mobile':'table'});
            check(visible(overlay),'View changes must retain loading');
          }
          const payload=JSON.stringify(events[0]);
          host.querySelector('[data-bc-refresh-container] span').click();
          check(events.length===2&&JSON.stringify(events[1])===payload,'Legacy refresh selector/payload/retry behavior');
          if(kind==='callback')check(loaderCalls===2,'Loader callback runs once per request');
          instance.setSource([],{from:0,total:0});
          check(!visible(overlay)&&contents.getAttribute('aria-busy')==='false','Empty response must clear loading');
          check(!host.querySelector('.grid-loading-content').hasChildNodes(),'Completed custom loader must be removed');
          instance.tryLoadData();
          instance.materialTemplate.dispose();
          check(!visible(overlay)&&contents.getAttribute('aria-busy')==='false','Disposal must clear loading');
          host.remove();cases++;
        }
      }
      // Callback failures must keep stale rows visible without leaving a permanent busy state.
      const host=document.createElement('div');document.body.append(host);
      const failure=new Error('Mock refresh failure');
      const grid=new window.grid.Grid(host,{culture:{template:'template4',labels:{}},refresh:true,paging:false,columns:{name:'Name'}},()=>{throw failure;},()=>{});
      grid.setSource([{name:'Kept row'}]);
      try {grid.tryLoadData();throw new Error('Missing callback failure');} catch(error){check(error===failure,'Original callback error must propagate');}
      check(!host.querySelector('[data-process]')&&host.textContent.includes('Kept row'),'Failure must clear loading without deleting data');
      grid.options.loader=()=>{throw failure;};
      try {grid.tryLoadData();throw new Error('Missing loader failure');} catch(error){check(error===failure,'Original loader error must propagate');}
      check(!host.querySelector('[data-process]'),'Loader exceptions must not leave loading active');
      grid.materialTemplate.dispose();host.remove();
      const filterHost=document.createElement('div');document.body.append(filterHost);
      const filterEvents=[];
      const filtered=new window.grid.Grid(filterHost,{culture:{template:'template4',labels:{}},process:'server',filter:'row',paging:[2],rowNumber:'',columns:{name:{title:'Name'}}},event=>filterEvents.push(event),()=>{});
      filtered.setSource([{name:'Alpha'}],{from:0,total:1});
      const input=filterHost.querySelector('[data-column-filter=name]');input.focus();
      for(const value of ['a','al']) {
        input.value=value;input.dispatchEvent(new Event('input'));
        input.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter'}));
        check(document.activeElement===input,'Pending server refresh must retain filter focus');
        check(filterEvents.at(-1).filter.name===value,'Server filter typing must continue while loading');
      }
      filtered.setSource([],{from:0,total:0});filtered.materialTemplate.dispose();filterHost.remove();
      return cases;
    });
    assert.equal(cases,60);
    // A real BasisCore refresh source, with latency confined to the demo response.
    const url=new URL('/component/configuration/mobileDesign/loading.html',process.env.GRID_STUDIO_URL||'http://localhost:18477/').href;
    await page.emulateMedia({reducedMotion:'no-preference'});
    for(const width of [1440,390,320]) {
      await page.setViewportSize({width,height:900});
      await page.goto(url);
      const grid=page.locator('#loading-grid');
      await grid.locator('tbody tr,.mobile-row').first().waitFor();
      if(width<600) assert.equal(await grid.locator('.preview-toolbar').evaluate(node=>getComputedStyle(node).paddingBlockStart),'0px','Do not add a second inset below a section header');
      const before=await grid.boundingBox();
      await grid.getByRole('button',{name:'تازه‌سازی',exact:true}).click();
      const overlay=grid.locator('.grid-loading-overlay');
      await overlay.waitFor({state:'visible'});
      assert.equal(await grid.locator('.grid-data-content').getAttribute('aria-busy'),'true');
      const bounds=await overlay.boundingBox();
      assert(bounds.x>=0&&bounds.x+bounds.width<=width+1,'Loading overlay overflows viewport');
      const indicator=await grid.locator('.grid-loading-content').boundingBox();
      assert(indicator.y>=0&&indicator.y+indicator.height<=900,'Long mobile lists must keep the loading indicator in view');
      assert(Math.abs((await grid.boundingBox()).height-before.height)<1,'Pending refresh changed populated grid height');
      await page.screenshot({path:`/tmp/template4-loading-${width}.png`,fullPage:true});
      await overlay.waitFor({state:'hidden',timeout:5000});
      assert.match(await page.locator('#updated').innerText(),/^آخرین به‌روزرسانی:/);
      assert.equal(await grid.locator('tbody tr,.mobile-row').count(),6);
    }
    await page.locator('#loader').selectOption('none');
    const updated=await page.locator('#updated').innerText();
    await page.locator('.refresh-button').click();
    assert(!await page.locator('.grid-loading-overlay').isVisible());
    await page.waitForFunction(previous=>document.getElementById('updated').textContent!==previous,updated);
    await page.locator('#loader').selectOption('custom');
    await page.locator('.refresh-button').click();
    await page.locator('.grid-loading-content strong').waitFor({state:'visible'});
    await page.locator('.grid-loading-overlay').waitFor({state:'hidden'});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.locator('#loader').selectOption('default');
    await page.locator('.refresh-button').click();
    await page.locator('.grid-loading-overlay').waitFor({state:'visible'});
    assert.equal(await page.locator('.grid-loading-default').evaluate(node=>getComputedStyle(node).backgroundImage),'none');
    assert.equal(await page.locator('.refresh-button>.lni').evaluate(node=>getComputedStyle(node).animationName),'none');
    await page.locator('.grid-loading-overlay').waitFor({state:'hidden'});
    assert.deepEqual(errors,[]);
    console.log('Loading: 60 client/server/mix, desktop/mobile, RTL/LTR and legacy loader configurations; refresh payloads/retry, view updates, empty responses, exceptions/disposal; native delayed refresh at 1440/390/320px, stable bounds, custom/off controls and reduced motion passed.');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
