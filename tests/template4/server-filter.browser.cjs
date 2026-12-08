const assert = require('node:assert/strict');
const {chromium} = require('playwright');

(async () => {
  const browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'});
  try {
    const page = await browser.newPage({viewport: {width: 430, height: 860}});
    await page.goto(process.env.GRID_STUDIO_URL || 'http://localhost:18477/component/configuration/mobileDesign/template4.html');
    await page.waitForFunction(() => typeof window.grid?.Grid === 'function');
    await page.clock.install({time: new Date('2026-11-22T00:00:00Z')});
    await page.clock.pauseAt(new Date('2026-11-22T00:00:01Z'));

    async function mount(filter, view, process = 'server') {
      await page.evaluate(({filter, view, process}) => {
        window.fixture?.grid.materialTemplate.dispose();
        document.getElementById('server-filter-fixture')?.remove();
        const host = document.createElement('div');
        host.id = 'server-filter-fixture';
        document.body.prepend(host);
        const events = [];
        const grid = new window.grid.Grid(host, {
          culture: {template: 'template4', labels: {}}, direction: 'rtl',
          filter, process, paging: [2], refresh: true, presentation: {view},
          ProcessActionType: {search: 'server', sort: 'client', paging: 'server'},
          columns: {name: 'Name', status: {title: 'Status', filterData: {type: 'select'}},
            date: {title: 'Date', filterData: {type: 'text', inputType: 'date'}}},
        }, data => events.push(data), () => {});
        grid.setSource([{name: 'Alpha', status: 'Initial'}], {from: 2, total: 3});
        window.fixture = {grid, events};
      }, {filter, view, process});
      return page.locator('#server-filter-fixture');
    }

    const events = () => page.evaluate(() => window.fixture.events);
    const respond = () => page.evaluate(() => window.fixture.grid.setSource(
      [{name: 'Beta', status: 'Updated'}], {from: 2, total: 3}));
    for (const [filter, view, process] of [['advanced', 'table', 'server'], ['row', 'mobile', 'mix']]) {
      const grid = await mount(filter, view, process);
      await grid.locator('.advanced-filter-button').click();
      const input = grid.locator('[data-panel-filter=name]');
      await input.fill('س');
      const original = await input.elementHandle();
      await respond();
      assert(await input.evaluate((node, before) => node === before && document.activeElement === node, original),
        'Replacing result rows must not detach or blur the panel input');
      assert.equal(await grid.locator('[data-panel-filter=status] option').last().textContent(), 'Updated');
      await page.clock.runFor(150);
      await page.keyboard.insertText('لام');
      await page.clock.runFor(299);
      assert.deepEqual(await events(), []);
      await page.clock.runFor(1);
      let [request] = await events();
      assert.equal((await events()).length, 1);
      assert.deepEqual(request.filter, {name: 'سلام'});
      assert.equal(request.pageNumber, 1);
      assert.deepEqual(JSON.parse(decodeURIComponent(request.urlencoded)).filter, request.filter);

      await page.keyboard.insertText(' دنیا');
      await respond();
      assert.equal(await input.inputValue(), 'سلام دنیا');
      await input.press('Enter');
      assert.deepEqual((await events())[1].filter, {name: 'سلام دنیا'});
      await page.clock.runFor(300);
      assert.equal((await events()).length, 2, 'Enter flushes without a second callback');

      await input.fill('Test');
      await grid.locator('[data-panel-filter=status]').selectOption('Updated');
      request = (await events())[2];
      assert.deepEqual(request.filter, {name: 'test', status: 'updated'});
      assert.equal((await events())[1].filter.name, 'سلام دنیا');
      await page.clock.runFor(300);
      assert.equal((await events()).length, 3, 'Selecting applies immediately and consumes the queued text');

      await input.fill('Clear me');
      await grid.locator('.clear-filters').click();
      await page.clock.runFor(300);
      assert.equal((await events()).length, 4);
      assert.equal((await events())[3].filter, undefined);
      await input.fill('Dispose me');
      await page.evaluate(() => window.fixture.grid.materialTemplate.dispose());
      await page.clock.runFor(300);
      assert.equal((await events()).length, 4);
    }

    const table = await mount('row', 'table');
    const headerInput = table.locator('[data-column-filter=name]');
    await headerInput.fill('AbCd');
    await headerInput.evaluate(input => input.setSelectionRange(1, 3, 'backward'));
    await respond();
    assert.deepEqual(await headerInput.evaluate(input => [document.activeElement === input, input.value,
      input.selectionStart, input.selectionEnd, input.selectionDirection]), [true, 'AbCd', 1, 3, 'backward']);
    await page.clock.runFor(300);
    assert.deepEqual((await events())[0].filter, {name: 'abcd'});

    const simple = await mount('simple', 'table');
    await simple.locator('.search-field input').fill('Beta');
    await page.clock.runFor(299);
    assert.deepEqual(await events(), []);
    await page.clock.runFor(1);
    assert.equal((await events())[0].filter, 'beta');

    const local = await mount('advanced', 'table', 'client');
    await local.locator('.advanced-filter-button').click();
    await local.locator('[data-panel-filter=name]').fill('Beta');
    assert.equal(await local.locator('tbody tr').count(), 0, 'Local filters still apply immediately');
    assert.deepEqual(await events(), []);
    console.log('Server filter: focus and drafts survive responses; RTL typing, 300 ms debounce, Enter, typed selects, clear/dispose and client filtering passed.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
