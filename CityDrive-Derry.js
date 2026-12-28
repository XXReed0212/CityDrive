'use strict';

// Items at the same position belong together. For example, a Small Car costs $45 per day.
const vehicleNames = ['Small Car', 'Sedan', 'SUV', 'Luxury Car', 'Van'];
const dailyRates = [45, 60, 85, 120, 100];

// Each extra has one price for the whole booking.
const serviceNames = ['GPS Navigation', 'Child Seat', 'Insurance'];
const servicePrices = [10, 8, 15];

// Keep the amounts for one booking so the summary and receipt can show the same details.
const quantities = [];
const rentalCosts = [];
const serviceCosts = [];
let days = 0;
let vehicleTotal = 0;
let serviceTotal = 0;
let discount = 0;
let amountDue = 0;

async function main() {
  console.log('Welcome to CityDrive Car Rental!');

  // 1. Ask for the number of each vehicle. Zero means the customer does not need it.
  for (let i = 0; i < vehicleNames.length; i++) {
    quantities[i] = await readNumber(vehicleNames[i] + ' quantity: ', 0);
  }
  days = await readNumber('Rental days: ', 1);

  // 2. Multiply each quantity by its daily rate and the shared rental period.
  for (let i = 0; i < vehicleNames.length; i++) {
    rentalCosts[i] = quantities[i] * dailyRates[i] * days;
    vehicleTotal = vehicleTotal + rentalCosts[i];
  }

  // 3. Charge for a service only if the customer selects it.
  for (let i = 0; i < serviceNames.length; i++) {
    let choice = await readNumber(serviceNames[i] + ' (1=yes, 0=no): ', 0, 1);
    if (choice === 1) {
      serviceCosts[i] = servicePrices[i];
    } else {
      serviceCosts[i] = 0;
    }
    serviceTotal = serviceTotal + serviceCosts[i];
  }

  // 4. Only the vehicle rent counts towards the $300 discount threshold.
  if (vehicleTotal >= 300) {
    discount = 30;
  } else {
    discount = 0;
  }
  amountDue = vehicleTotal + serviceTotal - discount;

  // 5. Show the bill before asking for payment. Keep comparisons in whole cents.
  const dueCents = amountDue * 100;
  if (!Number.isSafeInteger(dueCents)) {
    console.log('Booking total is too large.');
    return;
  }
  console.log('\n--- BOOKING SUMMARY ---');
  printCharges();

  // 6. A short payment must be replaced with a new offer for the full amount.
  let paidCents = await readPayment();
  while (paidCents < dueCents) {
    console.log('Insufficient payment. Enter the full amount again.');
    paidCents = await readPayment();
  }
  const changeCents = paidCents - dueCents;

  // 7. Print the receipt. Convert cents back to dollars with two decimal places.
  console.log('\n===== CITYDRIVE RENTAL RECEIPT =====');
  printCharges();
  console.log('Payment received: $' + (paidCents / 100).toFixed(2));
  console.log('Change: $' + (changeCents / 100).toFixed(2));
  console.log('Thank you for choosing CityDrive!');
}

// Show each vehicle and service, including those with a zero cost.
function printCharges() {
  for (let i = 0; i < vehicleNames.length; i++) {
    console.log(vehicleNames[i] + ': ' + quantities[i] + ' x $' + dailyRates[i]
      + ' x ' + days + ' day(s) = $' + rentalCosts[i]);
  }
  for (let i = 0; i < serviceNames.length; i++) {
    console.log(serviceNames[i] + ': $' + serviceCosts[i]);
  }

  // Show the two subtotals separately so the customer can check the discount.
  console.log('Vehicle rental total: $' + vehicleTotal);
  console.log('Additional services: $' + serviceTotal);
  console.log('Discount: $' + discount);
  console.log('Final amount: $' + amountDue);
}

// Reject empty strings, signs and letters by checking one character at a time.
function digitsOnly(text) {
  if (text === '') {
    return false;
  }
  for (let i = 0; i < text.length; i++) {
    if (text[i] < '0' || text[i] > '9') {
      return false;
    }
  }
  return true;
}

// Quantities start at 0, days start at 1 and service choices must be 0 or 1.
async function readNumber(question, minimum, maximum) {
  if (maximum === undefined) {
    maximum = Number.MAX_SAFE_INTEGER;
  }
  while (true) {
    const text = await ask(question);
    const number = Number(text);
    if (digitsOnly(text) && number >= minimum && number <= maximum) {
      return number;
    }
    if (maximum === 1) {
      console.log('Enter a whole number: 0 or 1.');
    } else {
      console.log('Enter a whole number of ' + minimum + ' or more.');
    }
  }
}

// Accept dollars with zero, one or two decimal places, such as 45, 45.5 or 45.50.
async function readPayment() {
  while (true) {
    const text = await ask('Payment amount: $');
    const parts = text.split('.');
    let valid = digitsOnly(parts[0]);
    if (parts.length === 2) {
      valid = valid && digitsOnly(parts[1]) && parts[1].length <= 2;
    } else if (parts.length > 2) {
      valid = false;
    }

    // Rounding avoids losing a cent when converting decimal dollars to cents.
    const cents = Math.round(Number(text) * 100);
    if (valid && Number.isSafeInteger(cents)) {
      return cents;
    }
    console.log('Enter dollars with up to two decimal places.');
  }
}

// Node.js input setup. In normal use, readline waits for an answer after each prompt.
const readline = require('node:readline/promises');
let answers;
if (process.argv[2] === '--demo') {
  // Sample booking for VS Code. The first payment is short and the second is sufficient.
  answers = ['1', '0', '1', '0', '0', '3', '1', '0', '1', '350', '400'];
} else if (!process.stdin.isTTY) {
  // Automated tests send all answers together, one per line.
  const fs = require('node:fs');
  answers = fs.readFileSync(0, 'utf8').split('\n');
}
const terminal = readline.createInterface({ input: process.stdin, output: process.stdout });

// Use the same questions for the keyboard, demo and test runs.
async function ask(question) {
  if (answers === undefined) {
    const answer = await terminal.question(question);
    return answer.trim();
  }
  if (answers.length === 0) {
    throw new Error('Booking cancelled before payment.');
  }
  const answer = answers.shift().trim();
  console.log(question + answer);
  return answer;
}

// Close the terminal input once the booking finishes.
main().finally(function () {
  terminal.close();
});
