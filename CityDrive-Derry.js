'use strict';

const { Readable } = require('node:stream');
const { createInterface } = require('node:readline');

// Keep each model beside its daily price so the prompt and receipt use the same order.
const vehicles = [
  ['Small Car', 45], ['Sedan', 60], ['SUV', 85], ['Luxury Car', 120], ['Van', 100]
];

// Service fees apply once to the whole booking.
const services = [['GPS Navigation', 10], ['Child Seat', 8], ['Insurance', 15]];

// Keep rental and service totals separate so extras cannot trigger a discount.
function quote(quantities, days, choices) {
  const rents = vehicles.map(([, rate], i) => quantities[i] * rate * days);
  const fees = services.map(([, fee], i) => choices[i] * fee);
  const vehicleTotal = rents.reduce((sum, cost) => sum + cost, 0);
  // Reject a booking if its total would exceed exact integer arithmetic.
  if (!Number.isSafeInteger(vehicleTotal + 33)) throw new Error('Booking total is too large.');
  const serviceTotal = fees.reduce((sum, cost) => sum + cost, 0);

  // The threshold includes a rental of exactly $300.
  const discount = vehicleTotal >= 300 ? 30 : 0;
  const amountDue = vehicleTotal + serviceTotal - discount;
  return { rents, fees, vehicleTotal, serviceTotal, discount, amountDue };
}

// A single iterator works with both interactive input and recorded test cases.
async function ask(lines, prompt) {
  process.stdout.write(prompt);
  const { value, done } = await lines.next();
  if (done) throw new Error('Booking cancelled before payment.');
  if (!process.stdin.isTTY || demo) console.log(value);
  return value.trim();
}

// Ask again if an entry is blank, fractional, negative or outside the allowed range.
async function readCount(lines, prompt, minimum = 0, maximum = Number.MAX_SAFE_INTEGER) {
  while (true) {
    const text = await ask(lines, prompt);
    const count = Number(text);
    if (/^\d+$/.test(text) && count >= minimum && count <= maximum) return count;
    console.log(`Enter a whole number from ${minimum} to ${maximum}.`);
  }
}

// Read decimal payments as integer cents, so change is exact even for $0.01.
async function takePayment(lines, amountDue) {
  const dueCents = BigInt(amountDue) * 100n;
  while (true) {
    const input = await ask(lines, 'Payment amount: $');
    if (!/^\d+(\.\d{1,2})?$/.test(input)) {
      console.log('Enter dollars with up to two decimal places.');
      continue;
    }
    const [whole, fraction = ''] = input.split('.');
    const paid = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));

    // Each retry replaces the previous offer. No partial payment is retained.
    if (paid >= dueCents) return { paid, change: paid - dueCents };
    console.log('Insufficient payment. Enter the full amount again.');
  }
}

// Always show two digits after the decimal point on the payment lines.
function money(cents) {
  return `$${cents / 100n}.${String(cents % 100n).padStart(2, '0')}`;
}

// Give each vehicle and service its own line, including unselected items.
function printCharges(bill, quantities, days) {
  vehicles.forEach(([name, rate], i) => {
    console.log(`${name}: ${quantities[i]} x $${rate} x ${days} day(s) = $${bill.rents[i]}`);
  });
  services.forEach(([name], i) => console.log(`${name}: $${bill.fees[i]}`));

  // Show how the rental and service subtotals lead to the full amount.
  console.log(`Vehicle rental total: $${bill.vehicleTotal}   Services: $${bill.serviceTotal}`);
  console.log(`Discount: $${bill.discount}   Final amount: $${bill.amountDue}`);
}

// Collect the fleet order before applying the shared rental period.
async function book(lines) {
  console.log('CITYDRIVE CAR RENTAL');
  const quantities = [];
  for (const [name] of vehicles) {
    quantities.push(await readCount(lines, `${name} quantity: `));
  }
  const days = await readCount(lines, 'Rental days: ', 1);

  // Only 0 and 1 are valid service selections.
  const choices = [];
  for (const [name] of services) {
    choices.push(await readCount(lines, `${name} (1=yes, 0=no): `, 0, 1));
  }

  // Display the quote before taking payment.
  const bill = quote(quantities, days, choices);
  console.log('\n--- BOOKING SUMMARY ---');
  printCharges(bill, quantities, days);
  const { paid, change } = await takePayment(lines, bill.amountDue);

  // Reuse the same itemised charges on the final receipt.
  console.log('\n===== CITYDRIVE RENTAL RECEIPT =====');
  printCharges(bill, quantities, days);
  console.log(`Payment received: ${money(paid)}   Change: ${money(change)}`);
  console.log('Thank you for choosing CityDrive!');
}

// Running with --demo replays the sample booking with an initial short payment.
const demo = process.argv.includes('--demo');
module.exports = { quote, money };

// Close the input stream even if the customer ends the session early.
if (require.main === module) {
  const input = demo
    ? Readable.from(['1\n0\n1\n0\n0\n3\n1\n0\n1\n350\n400\n'])
    : process.stdin;
  const rl = createInterface({ input, crlfDelay: Infinity });
  book(rl[Symbol.asyncIterator]())
    .catch(error => { console.error(error.message); process.exitCode = 1; })
    .finally(() => rl.close());
}
