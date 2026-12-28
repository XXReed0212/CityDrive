'use strict';

const { createInterface } = require('node:readline');

// Keep each model beside its daily price so the prompt and receipt use the same order.
const vehicles = [
  ['Small Car', 45], ['Sedan', 60], ['SUV', 85], ['Luxury Car', 120], ['Van', 100]
];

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

  // Multiply each daily rate by the requested count and the number of days.
  const rents = vehicles.map(([, rate], i) => quantities[i] * rate * days);
  const vehicleTotal = rents.reduce((sum, cost) => sum + cost, 0);
  console.log(`Vehicle rental total: $${vehicleTotal}`);
}

// Close the input stream even if the customer ends the session early.
if (require.main === module) {
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
  book(rl[Symbol.asyncIterator]())
    .catch(error => { console.error(error.message); process.exitCode = 1; })
    .finally(() => rl.close());
}
