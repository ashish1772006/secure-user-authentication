const crypto = require("node:crypto");

function createCsrfToken() {
  return crypto.randomBytes(32).toString("hex");
}

function csrfProtection(req, res, next) {
  if (!req.session.csrfToken) {
    req.session.csrfToken = createCsrfToken();
  }

  res.locals.csrfToken = req.session.csrfToken;

  if (req.method === "POST") {
    const submitted = req.body && req.body._csrf;
    const expected = req.session.csrfToken;

    if (
      typeof submitted !== "string" ||
      typeof expected !== "string" ||
      submitted.length !== expected.length ||
      !crypto.timingSafeEqual(Buffer.from(submitted), Buffer.from(expected))
    ) {
      return res.status(403).render("error", {
        title: "Request expired",
        message: "That form could not be verified. Please go back, refresh the page, and try again."
      });
    }
  }

  next();
}

function requireAuth(req, res, next) {
  if (!req.session.userId) {
    req.session.notice = { type: "info", message: "Please sign in to continue." };
    return res.redirect("/login");
  }
  next();
}

function attachUser(findUserById) {
  return (req, res, next) => {
    res.locals.currentUser = null;
    if (!req.session.userId) return next();

    const user = findUserById.get(req.session.userId);
    if (!user) {
      req.session.destroy(() => {});
      return next();
    }

    res.locals.currentUser = {
      id: user.id,
      name: user.name,
      email: user.email
    };
    next();
  };
}

module.exports = { csrfProtection, requireAuth, attachUser };