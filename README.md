# MediBook: doctor appointment booking

A full-stack MERN app with three kinds of account: patients book and pay, doctors run their schedule, and an admin manages the clinic.

**Live demo:** https://mrkmj.github.io/doctor-appointment-booking/
**Staff side:** https://mrkmj.github.io/doctor-appointment-booking/admin/

Both have one-click sample accounts. The demo runs entirely in your browser (see [Demo mode](#demo-mode)); the Express and MongoDB backend is in this repository and runs locally.

## Features

- **Patients:** register, filter doctors by speciality, book a half-hour slot in the next seven days, pay online, cancel, edit their profile and photo
- **Doctors:** dashboard with earnings, complete or cancel appointments, edit fee, bio and availability
- **Admin:** dashboard, all appointments, add doctors, switch a doctor's availability

## How it is built

| Folder | What it is |
| --- | --- |
| `frontend/` | Patient site: React, Vite, Tailwind CSS |
| `admin/` | Admin and doctor panel: React, Vite, Tailwind CSS |
| `backend/` | REST API: Express, Mongoose, JWT, Stripe Checkout |
| `shared/` | Booking rules and validation used by the API and the demo, plus common UI |

Some details worth a look:

- **No double booking.** A partial unique index on doctor, date and time makes MongoDB refuse the second of two simultaneous requests. Cancelling frees the slot.
- **Role separation.** Each token carries one role, and every query is limited to its owner's records.
- **Payments are checked with Stripe,** not taken from the redirect URL.
- **Paid visits need the clinic to cancel,** which marks a refund as due. Refunds themselves are made in Stripe.

## Run it locally

Needs Node.js 20.19 or newer.

```bash
npm install
npm run dev:memory     # API with a temporary database and sample data
npm run dev:frontend   # http://localhost:5173
npm run dev:admin      # http://localhost:5174
```

Run each `dev` command in its own terminal. The first `dev:memory` downloads MongoDB (about 600 MB on Windows).

Sample accounts, all with the password `demo1234`: `patient@demo.test`, `amara@demo.test` (doctor), `admin@demo.test`.

### With your own MongoDB

Copy `backend/.env.example` to `backend/.env`, fill it in, then run `npm run seed` (optional sample data, only added to an empty database) and `npm run dev:backend`. Set `STRIPE_SECRET_KEY` to a test key to turn on online payment.

### Tests

```bash
npm test
```

On Windows, if MongoDB fails to start from a deeply nested folder, set `MONGOMS_DOWNLOAD_DIR` to a short path.

## Demo mode

GitHub Pages only serves static files, so the live demo is built with `VITE_DEMO=true`. The apps then send the same API calls to `shared/demo-api.js`, which applies the same rules to data in `localStorage`. Nothing leaves the browser and no money is taken.

`npm run build:pages` writes that build to `pages/`.

## Known limits

- A patient who closes the tab before Stripe redirects back is not marked as paid, because there is no Stripe webhook yet.
- Photos are resized in the browser and stored in MongoDB, which suits a small clinic but not thousands of doctors.

## Credits

The feature set follows GreatStack's [Doctor Appointment Booking System tutorial](https://www.youtube.com/watch?v=eRTTlS0zaW8). The code, design and drawings here were written from scratch, and all people in the sample data are fictional.
