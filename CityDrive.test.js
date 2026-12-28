'use strict';

// These checks run separately from the booking program. Start them with node --test.
const test = require('node:test');
const assert = require('node:assert/strict');
const childProcess = require('node:child_process');
const path = require('node:path');

// Send answers to the same script used in the terminal and return its receipt.
function run(answers) {
  const file = path.join(__dirname, 'CityDrive-Derry.js');
  const result = childProcess.spawnSync(process.execPath, [file], {
    input: answers.join('\n') + '\n',
    encoding: 'utf8',
    timeout: 3000
  });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.split('===== CITYDRIVE RENTAL RECEIPT =====');
}

test('Sample booking shows all charges, payment and change', function () {
  const output = run([1, 0, 1, 0, 0, 3, 1, 0, 1, 400]);
  const receipt = output[1];
  assert.ok(receipt.includes('Small Car: 1 x $45 x 3 day(s) = $135'));
  assert.ok(receipt.includes('Sedan: 0 x $60 x 3 day(s) = $0'));
  assert.ok(receipt.includes('SUV: 1 x $85 x 3 day(s) = $255'));
  assert.ok(receipt.includes('GPS Navigation: $10'));
  assert.ok(receipt.includes('Child Seat: $0'));
  assert.ok(receipt.includes('Insurance: $15'));
  assert.ok(receipt.includes('Vehicle rental total: $390'));
  assert.ok(receipt.includes('Additional services: $25'));
  assert.ok(receipt.includes('Discount: $30'));
  assert.ok(receipt.includes('Final amount: $385'));
  assert.ok(receipt.includes('Payment received: $400.00'));
  assert.ok(receipt.includes('Change: $15.00'));
});

test('Exactly $300 qualifies and exact payment returns zero', function () {
  const output = run([0, 0, 0, 0, 1, 3, 0, 0, 0, 270]);
  const receipt = output[1];
  assert.ok(receipt.includes('Discount: $30'));
  assert.ok(receipt.includes('Final amount: $270'));
  assert.ok(receipt.includes('Change: $0.00'));
});

test('Extras raise $285 to $318 without triggering a discount', function () {
  const output = run([1, 0, 0, 2, 0, 1, 1, 1, 1, 318]);
  const receipt = output[1];
  assert.ok(receipt.includes('Discount: $0'));
  assert.ok(receipt.includes('Final amount: $318'));
});

test('Two short offers are replaced, never added together', function () {
  const output = run([1, 0, 1, 0, 0, 3, 1, 0, 1, 350, 384.99, 400]);
  const summary = output[0];
  const receipt = output[1];
  assert.equal(summary.split('Insufficient payment').length - 1, 2);
  assert.ok(receipt.includes('Payment received: $400.00'));
  assert.ok(receipt.includes('Change: $15.00'));
});

test('Invalid counts, days, service flags and currency are rejected', function () {
  const output = run(['', -1, 1.2, 1, 0, 0, 0, 0, 0, 1, 2, 0, 0, 0, 'abc', -5, 45.009, 45.01]);
  const summary = output[0];
  assert.equal(summary.split('Enter a whole number').length - 1, 5);
  assert.equal(summary.split('Enter dollars').length - 1, 3);
  assert.ok(output[1].includes('Change: $0.01'));
});

test('Multiple vehicles of all types share the rental period', function () {
  const output = run([2, 1, 1, 1, 1, 2, 1, 1, 1, 913]);
  const receipt = output[1];
  assert.ok(receipt.includes('Vehicle rental total: $910'));
  assert.ok(receipt.includes('Additional services: $33'));
  assert.ok(receipt.includes('Final amount: $913'));
});
