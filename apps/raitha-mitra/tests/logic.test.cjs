'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { test } = require('node:test');

const asset = name => fs.readFileSync(path.join(__dirname, '../assets', name), 'utf8');
function fixture() {
  const nodes = {};
  const elem = id => nodes[id] ??= {
    id, value: id === 'lang' ? 'en' : '', style: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {} },
    setAttribute() {}, getAttribute() { return ''; }, addEventListener() {},
    focus() {}, querySelector() { return elem('q'); }, querySelectorAll() { return []; },
    insertAdjacentHTML() {}, innerHTML: '', innerText: '', textContent: '',
    scrollIntoView() {}, className: '', hidden: false
  };
  const document = {
    getElementById: elem, addEventListener() {}, documentElement: {},
    hidden: false, querySelector() { return elem('s'); }
  };
  const ctx = vm.createContext({
    document, window: {}, navigator: {},
    localStorage: { getItem() { return null; }, setItem() {} },
    setInterval() {}, setTimeout, clearTimeout, Date, console, URL, Intl,
    requestAnimationFrame() {}, AbortController,
    fetch: async () => ({ ok: true, json: async () => ({ success: true, data: [] }) })
  });
  ctx.window = ctx;
  ctx.top = ctx;
  const run = code => vm.runInContext(code, ctx);
  run(asset('market-data.js'));
  // Avoid network/UI startup; exercise the real production functions against a DOM stub.
  const app = asset('app.js');
  const startup = /show\(4\);catalog\(\);dayBoard\(\);\s*$/;
  assert.match(app, startup);
  run(app.replace(startup, ''));
  run('mode=0;page=2;clearNum()');
  return { run, nodes };
}
const eq = (actual, expected) => assert.equal(String(actual), String(expected));

for (const [i, amount, expected, reversed] of [
  [0, 25, '2,500 kg', '0.25 q'],
  [1, 2, '20 q', '0.2 t'],
  [2, 3, '3,000 g', '0.003 kg'],
  [3, 2, '80 guntha', '0.05 acre'],
  [4, 1, '0.4046856422 ha', '2.4710538147 acre'],
  [5, 1089, '1 guntha', '11,85,921 ft²']
]) {
  test('conversion pair ' + (i + 1) + ' in both directions', () => {
    const { run } = fixture();
    run('activePair='+i+';reversePair=false;entry="'+amount+'"');
    eq(run('liveConversion()'), expected);
    run('reversePair=true');
    eq(run('liveConversion()'), reversed);
  });
}
test('rate times quantity in kilograms uses per-quintal price', () => {
  const { run } = fixture();
  run('rateMode=true;mandiRate=2400;entry="2500"');
  assert.match(run('liveConversion()'), /₹60,000/);
});
test('standard calculator follows multiplication precedence', () => {
  const { run } = fixture();
  run('press("1");press("2");press("+");press("3");press("×");press("4");press("=")');
  eq(run('entry'), '24');
});
test('divide by zero and clear', () => {
  const { run } = fixture();
  run('press("5");press("÷");press("0");press("=")');
  eq(run('calcError'), 'zero');
  run('press("C")');
  eq(run('entry'), '0');
});
test('calculator provides one integrated quick-conversion bar', () => {
  const { run } = fixture();
  eq(run('quickPairs.length'), 6);
  assert.match(run('standard()'), /id="agriBar"/);
  assert.doesNotMatch(run('calculator()'), /calcSwitch/);
});
test('market seed contains valid maize quote and positive modal price', () => {
  const { run } = fixture();
  const quote = run('representative(crop)');
  assert.ok(quote && quote[6] > 0);
});
test('historical change requires a matching previous-day market observation', () => {
  const { run } = fixture();
  run('let testRow=representative(crop),older=[...testRow];older[0]=isoOffset(testRow[0],-1);older[6]=testRow[6]-100;rememberRows(crop,[older])');
  eq(run('dayChange(crop,representative(crop)).value'), 100);
  assert.match(run('spark(crop,representative(crop))'), /polyline/);
  assert.match(run('chartRender(representative(crop))'), /polyline/);
});
test('market watchlist renders and quote transfers to earnings calculator', () => {
  const { run, nodes } = fixture();
  const rate = run('representative(crop)')[6];
  run('marketDetail();watchRender()');
  assert.match(nodes.marketDetail.innerHTML, /Calculate Earnings/);
  assert.match(nodes.watchlist.innerHTML, /Maize/);
  run('marketToCalc()');
  eq(run('mandiRate'), rate);
  eq(run('rateMode'), true);
  eq(run('entry'), '0');
});
test('sale estimate deducts crop and freight expenses', () => {
  const { run } = fixture();
  run('values.qty=25;values.price=2400;values.cost=15000;values.freight=500');
  assert.match(run('saleText()'), /₹44,500/);
});
