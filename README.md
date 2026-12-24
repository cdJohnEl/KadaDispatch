# KadaDispatch

A delivery app for sellers and dispatch riders in Nigeria. Sellers post deliveries, approved drivers accept them, and the recipient follows along from a link and confirms the handover with a code.

This is a **portfolio project**. It is not a running delivery business, and it takes no payments.

## What it does

**Sellers**
- Create deliveries one at a time or from a CSV file, priced by zone
- Share a tracking link on WhatsApp
- Record cash collected at the door, and confirm when the driver hands it over
- Cancel, confirm returns, and raise disputes

**Drivers** (once an admin has approved them)
- See open jobs by area. Street addresses and phone numbers appear only after accepting
- Move a delivery from pickup to doorstep, or give it back, or report that it failed
- Finish with the recipient's 6-digit code, plus an optional photo or signature

**Recipients**
- Open the tracking link without an account
- See progress, the driver's last location, the exact cash to pay, and their delivery code

**Admins**
- Approve drivers and resolve disputes

## How it is protected

The first version let any signed-in user make themselves an admin, edit wallets and change anyone's delivery. The fixes, and the tests that replay those attacks, are in this repository.

- **Browsers can only read.** `firestore.rules` limits each person to their own records. The one thing a browser may write is a driver's own online switch.
- **The server makes every change.** The routes in `app/api` check who is asking, set the price, and use transactions, so two drivers cannot take the same job.
- **The driver never sees the code.** It is stored apart from the delivery, and five wrong tries lock it for 15 minutes.
- `tests/` runs the attacks and the whole delivery flow against the Firebase emulators.

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS, shadcn/ui, Firebase Authentication, Cloud Firestore, Zod, Vitest.

## Design

The look comes from the checked, woven bags people carry goods in: a blue and red check with white labels stuck on top. Colours, type and wording rules are in [docs/brand.md](docs/brand.md).

## Run it locally

You need Node.js 20.9 or newer.

1. Install the packages: `npm install`
2. In the [Firebase console](https://console.firebase.google.com/), create a project, turn on Authentication with Email/Password, and create a Firestore database.
3. Copy `.env.example` to `.env.local` and fill it in.
4. Publish the rules: paste `firestore.rules` into Firestore Database > Rules in the console, or run `npx firebase-tools deploy --only firestore:rules --project YOUR_PROJECT_ID`
5. Start it: `npm run dev`

**To make an admin:** sign up normally, then change `role` to `admin` on your document in the `users` collection in the Firebase console. There is no way to do it from the app.

**To change prices:** edit `PRICES` in `lib/pricing.ts`. The current figures are examples.

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check types |
| `npm test` | Run the tests in the Firebase emulators (needs Java 11 or newer) |

## Before using it for real deliveries

These are not built, and would be needed first: a payment provider, identity checks for drivers, a privacy policy with data deletion, insurance, sign-up rate limits, and any courier licence that applies.

## License

This project is licensed under the MIT License.

## Author

**cdJohnEl**
- GitHub: [@cdJohnEl](https://github.com/cdJohnEl)
- Email: easykelchimdikejohn@gmail.com
