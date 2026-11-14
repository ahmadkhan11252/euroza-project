# Euroza

Euroza is a European recruitment and consultancy site. The site is static HTML, CSS, and JavaScript. Job cards, salaries, and testimonials are sample content. The phone, email, WhatsApp link, office address, and TikTok account are the client's. Office: Via Vicolo Moia, Iseo BS, Italy. TikTok: https://www.tiktok.com/@euroza1.

## Run locally

To receive customer names and messages, start the site with Node. Set `STAFF_PASSWORD` to the office password and `STAFF_SMTP_PASSWORD` to a Google app password for info.eurozaglobal@gmail.com. Do not commit either value. The customer list stays hidden until a code emailed to that inbox is entered.

```bash
npm install
npm start
```

Open http://127.0.0.1:8743. New accounts and contact-form messages are saved for Euroza. The staff page is http://127.0.0.1:8743/staff.html. Sign in with info.eurozaglobal@gmail.com, then type the code sent to that inbox. A plain preview without saving messages can still use `python3 -m http.server 8741`.

After signing in, the staff head can change that password on the staff page. Euroza emails a one-time confirmation link to info.eurozaglobal@gmail.com, using the same office mail as the sign-in code, and the password changes only after that link is opened. If the message cannot be sent, the staff password stays as it is and the page says the email was not sent.

A public account asks for a password. Euroza stores a hash of it, then emails a one-time verification link to the address the person entered. That link expires after 24 hours. Sign-in stays closed until the link is opened. If the message cannot be sent, the account is not created. On the sign-in page, Forgot password asks for an email and does not say whether that address is registered. When the account exists, Euroza emails a reset link that works once and expires after 30 minutes. The password stays the same if that message cannot be sent. Those messages use the same office mail password, `STAFF_SMTP_PASSWORD`. Do not commit it. If `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` are set, customer mail uses those instead.

## Case dashboard

The signed-in case dashboard is an Angular app with an Express and MongoDB API. It uses the same Euroza colours as `theme.css`. A new account on the public site is also saved for the staff page. The case dashboard remains a separate tool.

```bash
cd server
cp .env.example .env
npm install
npm run seed
npm start
```

In a second terminal:

```bash
cd client
npm install
npm start
```

The API listens on port 8742. The dashboard listens on port 4317. Leave `MONGO_URI` empty in `server/.env` to use the local database folder `server/.mongo`. Set `MONGO_URI` when you already have MongoDB.

To load the sample Italy student file, choose your own `SEED_PASSWORD` in `server/.env`, then run `npm run seed`. Leave that value out of the repository. The sample people are `amina.rahman@euroza.example` and `giulia.rossi@euroza.example`. The file is a student visa for Italy (Scholarship), at step 3. The case dashboard is a separate tool. The account a visitor creates on the public site is the one with email verification and password reset.

## What is included

- `index.html` — opens the site
- `home.html` — the main site home, with the Euroza Global Consultant opening
- `how-it-works.html`, `about.html` — the process and the company page
- `contact.html` — the enquiry form, which prepares an email in your own mail app
- `register.html`, `login.html`, `dashboard.html` — a public account with email verification and password reset. This browser keeps that person's application numbers, status, work-permit files, saved roles, documents, and messages
- `countries.html`, `country.html` — destination guides
- `jobs.html`, `job.html` — the four work visas (driving, warehouse, labour, construction) for France, Spain, Italy, the Czech Republic, Greece, Serbia, and Poland
- `data.js` — the stored country and job information
- `pages.js` — renders the country and job pages
- `style.css` — visual design
- `script.js` — mobile menu, copyright year, accounts, the dashboard, and the enquiry form
- `favicon.svg` — browser icon
