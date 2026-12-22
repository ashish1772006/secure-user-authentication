require("dotenv").config();

const path = require("node:path");
const express = require("express");
const session = require("express-session");
const SQLiteStore = require("connect-sqlite3")(session);
const bcrypt = require("bcryptjs");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

const { findUserByEmail, findUserById, createUser } = require("./db");
const { csrfProtection, requireAuth, attachUser } = require("./security");

const app = express();
const port = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

if (isProduction && (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32)) {
  throw new Error("Set SESSION_SECRET to a random value of at least 32 characters in production.");
}

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "..", "views"));
app.use(helmet());
app.use(express.static(path.join(__dirname, "..", "public")));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));

app.use(session({
  store: new SQLiteStore({
    db: "sessions.db",
    dir: path.resolve(process.env.DATABASE_FILE ? path.dirname(process.env.DATABASE_FILE) : "./data")
  }),
  name: "auth.sid",
  secret: process.env.SESSION_SECRET || "local-development-secret-change-before-deploying",
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    maxAge: 1000 * 60 * 60 * 8
  }
}));

app.use(attachUser(findUserById));
app.use((req, res, next) => {
  res.locals.notice = req.session.notice || null;
  delete req.session.notice;
  next();
});
app.use(csrfProtection);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: "Too many attempts. Please wait a little and try again."
});

function clean(value) {
  return typeof value === "string" ? value.trim() : "";
}

function validEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

app.get("/", (req, res) => {
  res.redirect(req.session.userId ? "/dashboard" : "/login");
});

app.get("/register", (req, res) => {
  if (req.session.userId) return res.redirect("/dashboard");
  res.render("register", { title: "Create account", errors: [], values: {} });
});

app.post("/register", authLimiter, async (req, res, next) => {
  try {
    const name = clean(req.body.name);
    const email = clean(req.body.email).toLowerCase();
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const errors = [];

    if (name.length < 2 || name.length > 60) errors.push("Name must be between 2 and 60 characters.");
    if (!validEmail(email)) errors.push("Enter a valid email address.");
    if (password.length < 8 || password.length > 72) errors.push("Password must be between 8 and 72 characters.");

    if (errors.length) {
      return res.status(422).render("register", {
        title: "Create account",
        errors,
        values: { name, email }
      });
    }

    if (findUserByEmail.get(email)) {
      return res.status(409).render("register", {
        title: "Create account",
        errors: ["An account with that email already exists. Try signing in instead."],
        values: { name, email }
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const result = createUser.run(name, email, passwordHash);

    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.userId = Number(result.lastInsertRowid);
      req.session.notice = { type: "success", message: "Your account is ready." };
      res.redirect("/dashboard");
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).render("register", {
        title: "Create account",
        errors: ["An account with that email already exists."],
        values: { name: clean(req.body.name), email: clean(req.body.email).toLowerCase() }
      });
    }
    next(error);
  }
});

app.get("/login", (req, res) => {
  if (req.session.userId) return res.redirect("/dashboard");
  res.render("login", { title: "Sign in", errors: [], values: {} });
});

app.post("/login", authLimiter, async (req, res, next) => {
  try {
    const email = clean(req.body.email).toLowerCase();
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const user = findUserByEmail.get(email);
    const passwordMatches = user
      ? await bcrypt.compare(password, user.password_hash)
      : false;

    if (!user || !passwordMatches) {
      return res.status(401).render("login", {
        title: "Sign in",
        errors: ["Email or password is incorrect."],
        values: { email }
      });
    }

    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.userId = user.id;
      req.session.notice = { type: "success", message: "Welcome back." };
      res.redirect("/dashboard");
    });
  } catch (error) {
    next(error);
  }
});

app.get("/dashboard", requireAuth, (req, res) => {
  res.render("dashboard", { title: "Dashboard" });
});

app.post("/logout", requireAuth, (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie("auth.sid", { httpOnly: true, sameSite: "lax", secure: isProduction });
    res.redirect("/login");
  });
});

app.use((req, res) => {
  res.status(404).render("error", {
    title: "Page not found",
    message: "The page you are looking for does not exist."
  });
});

app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  res.status(500).render("error", {
    title: "Something went wrong",
    message: "The request could not be completed. Please try again."
  });
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Authentication app running at http://localhost:${port}`);
  });
}

module.exports = app;