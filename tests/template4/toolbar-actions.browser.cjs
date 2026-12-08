const assert = require('node:assert/strict');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'});
  try {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}});
    await page.goto(process.env.GRID_STUDIO_URL || 'http://localhost:18477/component/configuration/mobileDesign/template4.html');
    await page.waitForFunction(() => typeof window.grid?.Grid === 'function');
    await page.evaluate(() => {
      const form = document.createElement('form');
      const host = document.createElement('div');
      host.id = 'toolbar-fixture';
      form.append(host);
      document.body.append(form);
      window.toolbarEvents = [];
      form.addEventListener('submit', event => {
        event.preventDefault();
        window.toolbarEvents.push('submit');
      });
      const onClick = ({event, selectedRows}) => window.toolbarEvents.push({
        id: event.currentTarget.dataset.gridToolbarAction, rows: selectedRows.map(row => row.id),
      });
      const options = {
        culture: {template: 'template4', labels: {mobileFilters: 'Filters'}}, process: 'client', filter: 'row',
        direction: 'rtl', paging: false, selectable: 'multi', refresh: true,
        columns: {name: {title: 'Name', filter: true}},
        toolbarActions: [
          {id: 'line', label: '<img src=x onerror=alert(1)>', icon: 'lni-plus', cssClass: ['route-action', 'primary accent'], onClick},
          {id: 'svg', label: 'Print routes', cssClass: 'print-action', icon: () => {
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', '0 0 16 16');
            const path = document.createElementNS(svg.namespaceURI, 'path');
            path.setAttribute('d', 'M2 8h12 M8 2v12');
            path.setAttribute('stroke', 'currentColor');
            svg.append(path);
            return svg;
          }, onClick},
          {id: 'image', label: 'Download flight route information', icon: () => new Image(), onClick},
          {id: 'text', label: 'Text only', icon: '<svg></svg>', onClick},
          {id: 'line', label: 'Duplicate', onClick},
          {id: 'invalid', label: 'Invalid', onClick: 'alert(1)'},
        ],
      };
      window.toolbarGrid = new window.grid.Grid(host, options, () => {}, () => {});
      window.toolbarGrid.setSource([{id: 1, name: 'First'}, {id: 2, name: 'Second'}]);
      const ltr = document.createElement('div');
      host.after(ltr);
      ltr.id = 'ltr-toolbar-fixture';
      new window.grid.Grid(ltr, {...options, direction: 'ltr', presentation: {view: 'mobile',search: true}}, () => {}, () => {})
        .setSource([{id: 1, name: 'First'}]);
      const legacy = document.createElement('div');
      host.after(legacy);
      legacy.id = 'legacy-toolbar-fixture';
      new window.grid.Grid(legacy, {...options, culture: {deviceId: 1, template: 'template1', labels: {}}}, () => {}, () => {});
    });
    const host = page.locator('#toolbar-fixture');
    const buttons = host.locator('[data-grid-toolbar-action]');
    const action = id => host.locator(`[data-grid-toolbar-action=${id}]`);
    assert.deepEqual(await buttons.evaluateAll(nodes => nodes.map(node => node.dataset.gridToolbarAction)), ['line', 'svg', 'image', 'text']);
    assert.equal(await page.locator('#legacy-toolbar-fixture [data-grid-toolbar-action]').count(), 0);
    assert.equal(await action('line').textContent(), '<img src=x onerror=alert(1)>');
    assert.equal(await action('line').locator('img').count(), 0);
    assert.equal(await action('line').locator('.lni.lni-plus[aria-hidden=true]').count(), 1);
    assert.equal(await host.locator('.button.button-outlined.route-action.primary.accent').count(), 1);
    assert.equal(await host.locator('.print-action svg[aria-hidden=true][focusable=false]').count(), 1);
    assert.equal(await action('image').locator('img[alt=""][aria-hidden=true]').count(), 1);
    assert.equal(await action('text').locator('.grid-toolbar-action-icon').count(), 0);
    await action('line').press('Enter');
    await host.locator('tbody input[type=checkbox]').nth(1).check();
    await action('svg').click();
    assert.equal(await host.locator('.preview-toolbar').isVisible(), true);
    await host.locator('.preview-toolbar').screenshot({path: '/tmp/grid-toolbar-actions-desktop.png'});
    const original = await action('svg').elementHandle();
    await page.setViewportSize({width: 320, height: 800});
    await page.evaluate(() => window.toolbarGrid.materialTemplate.updatePresentation({view: 'mobile'}));
    assert(await action('svg').evaluate((node, initial) => node === initial, original));
    for (const [id,direction] of [['toolbar-fixture','rtl'], ['ltr-toolbar-fixture','ltr']]) {
      const grid = page.locator('#' + id);
      const toolbar = grid.locator('.preview-toolbar');
      const bounds = await grid.boundingBox();
      const items = await toolbar.locator('[data-grid-toolbar-action], .refresh-button, .advanced-filter-button').all();
      const boxes = await Promise.all(items.map(item => item.boundingBox()));
      assert.equal(boxes.length, 6);
      for (const [index,box] of boxes.entries()) {
        const first = boxes[index - index % 3];
        assert(box.height >= 44 && box.x >= bounds.x && box.x + box.width <= bounds.x + bounds.width + 1);
        assert(Math.abs(box.width - boxes[0].width) < 1 && Math.abs(box.height - boxes[0].height) < 1, JSON.stringify({direction, index, boxes}));
        assert(Math.abs(box.y - first.y) < 1);
        if (index % 3) assert(direction === 'rtl' ? box.x < boxes[index - 1].x : box.x > boxes[index - 1].x);
      }
      assert(boxes[3].y >= boxes[0].y + boxes[0].height, 'Fourth button starts a new row');
      const search = toolbar.locator('.search-field');
      if (await search.isVisible()) {
        const box = await search.boundingBox();
        assert(box.width > 3 * boxes[0].width && box.y + box.height <= boxes[0].y);
      }
      await toolbar.screenshot({path: '/tmp/grid-toolbar-actions-mobile-' + direction + '.png'});
    }
    await host.locator('.advanced-filter-button').click();
    assert(await host.locator('.filter-panel').isVisible());
    await action('text').click();
    await host.locator('.preview-toolbar').screenshot({path: '/tmp/grid-toolbar-actions-mobile.png'});
    assert.deepEqual(await page.evaluate(() => window.toolbarEvents), [
      {id: 'line', rows: []}, {id: 'svg', rows: [2]}, {id: 'text', rows: [2]},
    ]);
    console.log('Toolbar actions: icons, safe text, classes, live selection, keyboard/form behavior, mobile wrapping, and legacy isolation passed.');
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1;});
