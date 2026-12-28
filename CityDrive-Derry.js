'use strict';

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
  const serviceTotal = fees.reduce((sum, cost) => sum + cost, 0);

  // The threshold includes a rental of exactly $300.
  const discount = vehicleTotal >= 300 ? 30 : 0;
  const amountDue = vehicleTotal + serviceTotal - discount;
  return { rents, fees, vehicleTotal, serviceTotal, discount, amountDue };
}

// Ask again if an entry is blank, fractional, negative or outside the allowed range.
async function readCount(lines, prompt, minimum = 0, maximum = 999999) {
  while (true) {
    process.stdout.write(prompt);
    const { value, done } = await lines.next();
    if (done) throw new Error('Booking cancelled before payment.');
    const text = value.trim();
    const count = Number(text);
    if (/^\d+$/.test(text) && count >= minimum && count <= maximum) return count;
    console.log(`Enter a whole number from ${minimum} to ${maximum}.`);
  }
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
  console.log(bill);
}

module.exports = { quote };

// Close the input stream even if the customer ends the session early.
if (require.main === module) {
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  book(rl[Symbol.asyncIterator]())
    .catch(error => { console.error(error.message); process.exitCode = 1; })
    .finally(() => rl.close());
}
