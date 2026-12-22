# Secure User Authentication

A small authentication app built with Node.js, Express, EJS, and SQLite. It includes account registration, sign-in, sign-out, session handling, and a dashboard that requires an authenticated session.

## Features

- Register with a name, email address, and password
- Sign in with email and password
- Password hashing with bcrypt
- SQLite database for user records and sessions
- Protected dashboard route
- Session ID regeneration after successful sign-in
- CSRF token checks on form submissions
- Basic rate limiting on registration and login
- Helmet security headers and HTTP-only session cookies
- Responsive layout and password visibility toggle

## Requirements

- Node.js 20 or later
- npm

## Run locally

1. Clone the repository and open the project folder.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy the environment example:

   ```bash
   cp .env.example .env
   ```

4. Change `SESSION_SECRET` in `.env` to a long random value. For example, generate one with:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

6. Open [http://localhost:3000](http://localhost:3000).

The SQLite files are created in the `data` directory on first run.

## Project structure

```text
secure-user-authentication/
├── data/                 # Created automatically; database files are ignored by Git
├── public/
│   ├── css/styles.css
│   └── js/main.js
├── src/
│   ├── db.js
│   ├── security.js
│   └── server.js
├── views/
│   ├── partials/
│   ├── dashboard.ejs
│   ├── error.ejs
│   ├── login.ejs
│   └── register.ejs
├── .env.example
├── .gitignore
└── package.json
```
## Screenshots

### Registration Page
![Registration Page](screenshots/register.png)

### Login Page
![Login Page](screenshots/login.png)

### Dashboard
![Dashboard](screenshots/dashboard.png)

## Routes

| Method | Route | Purpose |
| --- | --- | --- |
| GET | `/register` | Show registration form |
| POST | `/register` | Create an account |
| GET | `/login` | Show sign-in form |
| POST | `/login` | Authenticate a user |
| GET | `/dashboard` | Protected dashboard |
| POST | `/logout` | End the current session |

## Security notes

Passwords are never stored in plain text. The app stores bcrypt hashes and uses parameterized SQL statements for database operations. Form submissions are checked with a session-bound CSRF token. Login and registration endpoints have a basic request limit.

For production, use HTTPS, set a strong `SESSION_SECRET`, configure the app behind a trusted proxy if needed, and review rate limits and session lifetime for your deployment. The default local secret is only for development.

## Push to GitHub

Create an empty repository on GitHub, then run these commands from this folder:

```bash
## Push to GitHub

Create an empty repository on GitHub, then run these commands from this folder:

```bash
git init
git add .
git commit -m "Build secure user authentication app"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Do not commit `.env`, database files, or `node_modules`.
```

Do not commit `.env`, database files, or `node_modules`.
