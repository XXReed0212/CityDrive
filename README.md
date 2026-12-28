# CityDrive Car Rental

Run `node CityDrive-Derry.js` in a terminal with Node.js 24. No npm packages are needed.

Enter the five vehicle counts and a positive number of rental days. Choose 1 or 0 for each service. Enter the full payment in dollars, for example 400 or 400.50. A new offer replaces a rejected amount.

## Follow the code

Start with the seven steps inside `main()`. Each array holds one kind of information. At index 0, `vehicleNames[0]` is Small Car and `dailyRates[0]` is 45. For one car over three days, `rentalCosts[0]` is 1 × 45 × 3 = 135.

The first two loops read the vehicle quantities and calculate rent. The service loop adds each selected fee once. The discount uses only `vehicleTotal`. The payment loop compares whole cents to avoid rounding errors when giving change.

`printCharges()` displays the same figures before and after payment. The input functions at the bottom of the file check entries and wait for the next line.

## Run checks

- `node CityDrive-Derry.js --demo` replays a $385 booking with a rejected $350 offer and an accepted $400 payment. Change is $15.
- `node --test` runs six separate tests. The test file is optional when running the booking program.
- In VS Code, set breakpoints on `while (paidCents < dueCents)` and `const changeCents = paidCents - dueCents;` in `main()`. Run **CityDrive sample booking**. The amount due stays at 38500 cents and the payment changes from 35000 to 40000 cents.
