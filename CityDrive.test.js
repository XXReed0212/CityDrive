'use strict';

// Run with "node --test" from the project folder. No packages are required.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { join } = require('node:path');
const { quote } = require('./CityDrive-Derry.js');

// Pipe keystrokes into the real command-line program and check for a clean exit.
function run(entries) {
  const result = spawnSync(process.execPath, [join(__dirname, 'CityDrive-Derry.js')], {
    input: entries.join('\n') + '\n', encoding: 'utf8', timeout: 3000
  });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout;
}

test('Sample booking: three days, two vehicles and two services', () => {
  const bill = quote([1, 0, 1, 0, 0], 3, [1, 0, 1]);
  assert.deepEqual(bill, { rents: [135, 0, 255, 0, 0], fees: [10, 0, 15],
    vehicleTotal: 390, serviceTotal: 25, discount: 30, amountDue: 385 });
});

test('Exactly $300 qualifies and exact payment returns zero', () => {
  const out = run([0, 0, 0, 0, 1, 3, 0, 0, 0, 270]);
  assert.match(out, /Discount: \$30 +Final amount: \$270/);
  assert.match(out, /Change: \$0\.00/);
});

test('Extras raise $285 to $318 without triggering a discount', () => {
  const out = run([1, 0, 0, 2, 0, 1, 1, 1, 1, 318]);
  assert.match(out, /Discount: \$0 +Final amount: \$318/);
});

test('Two short offers are replaced, never added together', () => {
  const out = run([1, 0, 1, 0, 0, 3, 1, 0, 1, 350, 384.99, 400]);
  assert.equal(out.match(/Insufficient payment/g).length, 2);
  assert.match(out, /Payment received: \$400\.00 +Change: \$15\.00/);
});

test('Invalid counts, days, service flags and currency are rejected', () => {
  const out = run(['', -1, 1.2, 1, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 'abc', -5, 45.009, 45.01]);
  assert.equal(out.match(/Enter a whole number/g).length, 5);
  assert.equal(out.match(/Enter dollars/g).length, 3);
  assert.match(out, /Change: \$0\.01/);
});

test('Multiple vehicles of all types share the rental period', () => {
  const bill = quote([2, 1, 1, 1, 1], 2, [1, 1, 1]);
  assert.equal(bill.vehicleTotal, 910);
  assert.equal(bill.amountDue, 913);
});
