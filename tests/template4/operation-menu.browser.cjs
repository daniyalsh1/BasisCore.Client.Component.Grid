const assert = require('node:assert/strict');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome',headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto(process.env.GRID_STUDIO_URL || 'http://localhost:18477/component/configuration/mobileDesign/template4.html');
    await page.waitForFunction(() => typeof window.grid?.Grid === 'function');
    // Original, unpatched Visa offsets and the more specific shared panel rule.
    const profiles = [
      '.iconsDetail{left:100%!important;width:130px!important}',
      '.iconsDetail{left:-100%!important;width:150px!important}',
      '[data-bc-grid] table[data-bc-table] .iconsOperations .iconsDetail{position:absolute;top:100%;left:50%;transform:translateX(-50%);transition:all .5s}',
      '.iconsDetail{position:absolute!important;inset:50px 30px 20px 100%!important;margin:12px!important;transform:translate(-50%,-20px)!important}',
    ];
    const openMenu = async trigger => {
      await trigger.scrollIntoViewIfNeeded();
      await trigger.click();
      const menu=page.locator('#menu-fixture .iconsDetail:popover-open');
      await menu.waitFor({state:'visible'});
      const anchor=await trigger.boundingBox(), bounds=await menu.boundingBox();
      const viewport=page.viewportSize();
      assert(bounds.x>=7&&bounds.y>=7&&bounds.x+bounds.width<=viewport.width-7&&bounds.y+bounds.height<=viewport.height-7,'Menu outside viewport');
      assert(bounds.x<=anchor.x+anchor.width&&bounds.x+bounds.width>=anchor.x,'Menu detached horizontally');
      const below=Math.abs(bounds.y-anchor.y-anchor.height-4)<2;
      const above=Math.abs(bounds.y+bounds.height-anchor.y+4)<2;
      assert(below||above,'Menu must sit next to its trigger, flipping above at the bottom edge');
      assert(await menu.evaluate(element=>{
        const r=element.getBoundingClientRect();
        return element.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
      }),'Menu is clipped or covered');
      return menu;
    };
    const mount = async ({css,direction,view,large=false,panelMarkup=false}) => {
      await page.setViewportSize({width:view==='mobile'?390:1440,height:900});
      await page.evaluate(({css,direction,view,large,panelMarkup})=>{
        window.menuFixture?.materialTemplate.dispose();
        document.getElementById('menu-fixture')?.remove();
        document.getElementById('menu-fixture-css')?.remove();
        const style=document.createElement('style');style.id='menu-fixture-css';
        style.textContent=(panelMarkup
          ? 'table[data-bc-table] .iconsDetail{display:none;width:100px}table[data-bc-table] .show .iconsDetail{display:block}table[data-bc-table] .iconItem{display:flex;align-items:center}'
          : '.iconsOperations{position:relative}.iconsDetail{display:none;position:absolute;padding:8px;border:1px solid #ccc;background:white}.iconsOperations.show .iconsDetail{display:block}.iconsDetail button{display:block;min-height:36px}')+css;
        document.head.append(style);
        const host=document.createElement('div');host.id='menu-fixture';
        host.style.cssText='position:fixed;bottom:8px;left:8px;width:min(760px,calc(100vw - 16px));max-height:calc(100vh - 16px);overflow:auto;background:white';
        document.body.append(host);window.menuClicks=0;
        const menu=scope=>`<div class="iconsOperations"><button type="button" class="icon" data-menu-trigger="${scope}" onclick="this.parentElement.classList.toggle('show')">Actions</button><div class="iconsDetail" ${large?'style="width:1000px!important;height:1200px!important"':''}><button type="button" data-menu-edit onclick="window.menuClicks++">Edit</button><button type="button">Disable</button>${large?'<div style="height:1600px"></div>':''}</div></div>`;
        const panelMenu=()=>`<div class="iconContainer iconsOperations"><div class="icon" data-menu-trigger="row" onclick="this.parentElement.classList.toggle('show')"><svg width="6" height="20" viewBox="0 0 6 20" aria-hidden="true"><circle cx="3" cy="3" r="2"/><circle cx="3" cy="10" r="2"/><circle cx="3" cy="17" r="2"/></svg></div><div class="iconsDetail">${['Edit route','Disable route','Delete route'].map(label=>`<a class="iconItem" onclick="window.menuClicks++"><span class="title">${label}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 11h14v2H5z"/></svg></a>`).join('')}<a class="iconItem" hidden>Hidden action</a></div></div>`;
        window.menuFixture=new window.grid.Grid(host,{
          culture:{template:'template4',labels:{}},process:'client',filter:'none',paging:false,rowNumber:'',direction,
          selectable:'multi',selectAll:true,
          columns:{name:{title:'Name'},operation:{title:panelMarkup?'Actions':menu('bulk'),sort:false,filter:false,cellMaker:panelMarkup?panelMenu:()=>menu('row')}},
          presentation:{view,titleKey:'name'},
        },()=>{},()=>{});
        const rows=[{name:'First record'},{name:'Second record'},{name:'Last record'}];
        window.menuFixture.setSource(rows);window.menuFixture.setSelectedRows([rows[0]]);
        window.originalMenu=host.querySelector('.iconsDetail');
      },{css,direction,view,large,panelMarkup});
    };
    let cases=0;
    for(const css of profiles) for(const direction of ['rtl','ltr']) for(const view of ['table','mobile']) {
      await mount({css,direction,view});
      const triggers=page.locator('#menu-fixture [data-menu-trigger]:visible');
      assert.equal(await triggers.count(),4,'Expected three row menus and one bulk menu');
      for(const trigger of await triggers.all()) {
        const menu=await openMenu(trigger);
        if(css===profiles[0]||css===profiles[1]) assert.equal((await menu.boundingBox()).width,css===profiles[0]?130:150,'Custom widget menu width must be retained');
        await menu.locator('[data-menu-edit]').click();
        await page.keyboard.press('Escape');
        await menu.waitFor({state:'hidden'});
      }
      assert.equal(await page.evaluate(()=>window.menuClicks),4,'Original action handlers must run exactly once');
      assert(await page.evaluate(()=>document.getElementById('menu-fixture').contains(window.originalMenu)),'Original menu nodes must not be replaced or moved out of the grid');
      if(css===profiles[0]&&direction==='rtl') {
        await openMenu(triggers.last());
        await page.screenshot({path:`/tmp/grid-operation-menu-${view}.png`});
        await page.keyboard.press('Escape');
      }
      cases++;
    }
    // Keep oversized menus usable; scrolling their contents must not dismiss them.
    await mount({css:profiles[3],direction:'rtl',view:'mobile',large:true});
    await page.setViewportSize({width:320,height:844});
    const trigger=page.locator('#menu-fixture [data-menu-trigger=row]').last();
    await trigger.click();
    const menu=page.locator('#menu-fixture .iconsDetail:popover-open');
    await menu.waitFor({state:'visible'});
    const bounds=await menu.boundingBox();
    assert(bounds.x>=7&&bounds.y>=7&&bounds.x+bounds.width<=313&&bounds.y+bounds.height<=837,'Oversized menu must fit 320px viewport');
    await menu.evaluate(element=>{element.scrollTop=100;});
    await page.waitForTimeout(50);
    assert(await menu.isVisible(),'Scrolling menu contents must not close it');
    await page.evaluate(()=>window.dispatchEvent(new Event('scroll')));
    assert(await menu.isVisible(),'Queued or unrelated scrolls must not dismiss a correctly anchored menu');
    await page.evaluate(()=>document.getElementById('menu-fixture').style.bottom='32px');
    await page.evaluate(()=>window.dispatchEvent(new Event('scroll')));
    await menu.waitFor({state:'hidden'});
    await trigger.click();await menu.waitFor({state:'visible'});
    await page.locator('#menu-fixture .mobile-rows').dispatchEvent('scroll');
    await menu.waitFor({state:'hidden'});
    await trigger.click();await menu.waitFor({state:'visible'});
    await page.setViewportSize({width:390,height:844});
    await menu.waitFor({state:'hidden'});
    for (const [direction,width,native] of [['rtl',320,true],['ltr',390,true],['rtl',320,false]]) {
      if (!native) await page.evaluate(()=>{HTMLElement.prototype.showPopover=undefined;});
      await mount({css:'',direction,view:'mobile',panelMarkup:true});
      await page.setViewportSize({width,height:844});
      const row=page.locator('#menu-fixture .mobile-row').first();
      const trigger=row.locator('[data-menu-trigger=row]');
      const menu=row.locator('.iconsDetail');
      assert.equal(await menu.evaluate(el=>getComputedStyle(el).display),'none','Table-only panel CSS must not leave mobile actions visible before click');
      const heading=row.locator('.mobile-row-heading');
      const height=(await heading.boundingBox()).height;
      if (native) await openMenu(trigger);
      else await trigger.click();
      const actions=await menu.locator('.iconItem:visible').all();
      assert.equal(actions.length,3,'Hidden widget actions must stay hidden');
      const bounds=await menu.boundingBox();
      assert(bounds.width>=120&&bounds.x>=0&&bounds.x+bounds.width<=width,'Mobile menu must fit the viewport without collapsing to trigger width');
      for (const action of actions) {
        const [label,icon]=await Promise.all(['.title','svg'].map(selector=>action.locator(selector).boundingBox()));
        assert(Math.abs(label.y+label.height/2-icon.y-icon.height/2)<2,'Mobile labels and icons must share a row');
        assert(icon.width<=24&&label.x>=bounds.x&&label.x+label.width<=bounds.x+bounds.width,'Mobile action contents must fit inside the menu');
      }
      assert.equal((await heading.boundingBox()).height,height,'Opening the menu must not resize the card header');
      if (native) await page.screenshot({path:`/tmp/grid-panel-mobile-menu-${direction}.png`});
      await actions[0].click();
      assert.equal(await page.evaluate(()=>window.menuClicks),1,'Mobile panel action handler must run once');
      if (native) await page.keyboard.press('Escape');
      else await trigger.click();
      await menu.waitFor({state:'hidden'});
    }
    await page.evaluate(()=>{window.menuFixture.materialTemplate.dispose();document.getElementById('menu-fixture').remove();});
    assert.deepEqual(errors,[]);
    console.log(`Operation menus: ${cases} legacy-CSS/RTL/LTR/desktop/mobile fixtures, 64 row/bulk anchors, and three mobile panel markup cases (including fallback) passed.`);
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
