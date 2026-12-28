# CityDrive Car Rental

Run `node CityDrive-Derry.js` in a terminal with Node.js 24. No installation of npm packages is needed.

Enter the five vehicle counts and a positive rental period. For each service, enter 1 or 0. When asked for payment, enter the full amount in dollars, for example 400 or 400.50. Each new attempt replaces a rejected amount.

## Check the booking

- `node CityDrive-Derry.js --demo` replays the example with a $350 attempt followed by $400. Expected change is $15.
- `node --test` checks pricing, the $300 threshold, retries, validation and change.
- In VS Code, open the project folder, set a breakpoint at the payment comparison in takePayment and run **CityDrive sample booking**. At the first pause, paid is 35000 cents and dueCents is 38500. Continue to check the second payment of 40000 cents.
