import "dotenv/config";
import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import express from "express";
import rateLimit from "express-rate-limit";
import pg from "pg";

const { Pool } = pg;
const app = express();
const port = Number(process.env.PORT || 3001);
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/solacia_community",
  ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
  connectionTimeoutMillis: 3000,
});

const scrypt = promisify(scryptCallback);
const SESSION_COOKIE = "solacia_session";
const SESSION_LIFETIME_SECONDS = 7 * 24 * 60 * 60;
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, response) => response.status(429).json({ error: "Too many sign-in attempts. Please wait a little and try again." }),
});

app.use(express.json({ limit: "32kb" }));

function digest(value) {
  return createHash("sha256").update(value).digest("hex");
}

function readSessionToken(request) {
  const cookieHeader = request.headers.cookie || "";
  const sessionCookie = cookieHeader.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return sessionCookie ? sessionCookie.slice(SESSION_COOKIE.length + 1) : null;
}

function setSessionCookie(response, token) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader("Set-Cookie", `${SESSION_COOKIE}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_LIFETIME_SECONDS}${secure}`);
}

function clearSessionCookie(response) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  response.setHeader("Set-Cookie", `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`);
}

async function createSession(userId, database = pool) {
  const token = randomBytes(32).toString("base64url");
  await database.query("DELETE FROM auth_sessions WHERE expires_at <= NOW()");
  await database.query(
    "INSERT INTO auth_sessions (user_id, token_hash, expires_at) VALUES ($1, $2, NOW() + INTERVAL '7 days')",
    [userId, digest(token)],
  );
  return token;
}

async function loadUser(request) {
  const token = readSessionToken(request);
  if (!token) return null;
  const result = await pool.query(
    `SELECT u.id, u.name, u.email, u.role
     FROM auth_sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > NOW() AND u.is_active = TRUE`,
    [digest(token)],
  );
  return result.rows[0] || null;
}

async function requireAuthenticated(request, response, next) {
  try {
    const user = await loadUser(request);
    if (!user) return response.status(401).json({ error: "Please sign in to continue." });
    request.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

function requireAdmin(request, response, next) {
  if (request.user?.role !== "admin") {
    return response.status(403).json({ error: "Only an appointed community admin can do that." });
  }
  return next();
}

function validEmail(value) {
  return typeof value === "string"
    && value.length <= 254
    && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function normalizePhone(value) {
  if (typeof value !== "string" || value.trim() === "") return null;
  const phone = value.trim().replace(/[\s()-]/g, "");
  return /^\+[1-9]\d{7,14}$/.test(phone) ? phone : undefined;
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt}$${hash.toString("hex")}`;
}

async function verifyPassword(password, storedHash) {
  const [algorithm, salt, expectedHex] = String(storedHash).split("$");
  if (algorithm !== "scrypt" || !salt || !expectedHex) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const actual = await scrypt(password, salt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function whatsAppIsConfigured() {
  return Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

async function sendWhatsAppNotice(phone, title, summary) {
  const version = process.env.WHATSAPP_GRAPH_API_VERSION || "v22.0";
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME || "community_notice";
  const templateLanguage = process.env.WHATSAPP_TEMPLATE_LANGUAGE || "en";
  const url = `https://graph.facebook.com/${version}/${encodeURIComponent(process.env.WHATSAPP_PHONE_NUMBER_ID)}/messages`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: phone,
      type: "template",
      template: {
        name: templateName,
        language: { code: templateLanguage },
        components: [{
          type: "body",
          parameters: [
            { type: "text", text: title },
            { type: "text", text: summary },
          ],
        }],
      },
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`Meta WhatsApp Cloud API returned HTTP ${response.status}.`);
  }
}

let notificationBatchRunning = false;
let notificationRecoveryDone = false;

async function processWhatsAppQueue() {
  if (!whatsAppIsConfigured() || notificationBatchRunning) return;
  notificationBatchRunning = true;
  try {
    if (!notificationRecoveryDone) {
      await pool.query(
        `UPDATE notice_notifications
         SET status = 'pending', updated_at = NOW()
         WHERE status = 'sending' AND updated_at < NOW() - INTERVAL '10 minutes'`,
      );
      notificationRecoveryDone = true;
    }
    const result = await pool.query(
      `WITH picked AS (
         SELECT id FROM notice_notifications
         WHERE status = 'pending' AND next_attempt_at <= NOW()
         ORDER BY created_at
         LIMIT 5
         FOR UPDATE SKIP LOCKED
       )
       UPDATE notice_notifications n
       SET status = 'sending', attempts = n.attempts + 1, updated_at = NOW()
       FROM picked
       WHERE n.id = picked.id
       RETURNING n.id, n.user_id, n.notice_id, n.attempts`,
    );

    for (const delivery of result.rows) {
      try {
        const recipient = await pool.query(
          `SELECT u.whatsapp_phone, n.title, n.summary
           FROM users u
           JOIN notices n ON n.id = $2
           WHERE u.id = $1 AND u.whatsapp_opt_in = TRUE AND u.is_active = TRUE`,
          [delivery.user_id, delivery.notice_id],
        );
        if (recipient.rowCount === 0 || !recipient.rows[0].whatsapp_phone) {
          await pool.query(
            "UPDATE notice_notifications SET status = 'failed', last_error = 'Resident no longer has WhatsApp alerts enabled.', updated_at = NOW() WHERE id = $1",
            [delivery.id],
          );
          continue;
        }

        const { whatsapp_phone: phone, title, summary } = recipient.rows[0];
        await sendWhatsAppNotice(phone, title, summary);
        await pool.query(
          "UPDATE notice_notifications SET status = 'sent', sent_at = NOW(), last_error = NULL, updated_at = NOW() WHERE id = $1",
          [delivery.id],
        );
      } catch (error) {
        const status = delivery.attempts < 3 ? "pending" : "failed";
        await pool.query(
          `UPDATE notice_notifications
           SET status = $1,
               next_attempt_at = CASE WHEN $1 = 'pending' THEN NOW() + INTERVAL '5 minutes' ELSE next_attempt_at END,
               last_error = $2,
               updated_at = NOW()
           WHERE id = $3`,
          [status, error.message.slice(0, 200), delivery.id],
        );
        console.error("WhatsApp notice delivery failed:", error.message);
      }
    }
  } catch (error) {
    console.error("WhatsApp notification queue could not be processed:", error.message);
  } finally {
    notificationBatchRunning = false;
  }
}

app.get("/api/health", async (_request, response) => {
  try {
    await pool.query("SELECT 1");
    response.json({ status: "ok", database: "connected" });
  } catch {
    response.status(503).json({ status: "error", database: "unavailable", message: "PostgreSQL is not reachable. Start PostgreSQL and check DATABASE_URL." });
  }
});

app.get("/api/content", async (_request, response, next) => {
  try {
    const [events, amenities, committee, contacts, downloads] = await Promise.all([
      pool.query("SELECT id, to_char(event_date, 'DD') AS day, upper(to_char(event_date, 'Mon')) AS month, to_char(event_date, 'YYYY') AS year, title, type, to_char(event_time, 'FMHH12:MI AM') AS time, location FROM events WHERE is_published = true AND event_date >= CURRENT_DATE ORDER BY event_date, event_time LIMIT 10"),
      pool.query("SELECT icon, name, detail, photo FROM amenities WHERE is_published = true ORDER BY sort_order"),
      pool.query("SELECT name, role, initials, note FROM committee_members WHERE is_published = true ORDER BY sort_order"),
      pool.query("SELECT icon, title, subtitle, phone FROM community_contacts WHERE is_published = true ORDER BY sort_order"),
      pool.query("SELECT title, description, file, type FROM downloads WHERE is_published = true ORDER BY sort_order"),
    ]);
    response.json({
      events: events.rows,
      amenities: amenities.rows,
      committee: committee.rows,
      contacts: contacts.rows,
      downloads: downloads.rows,
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/auth/me", async (request, response, next) => {
  try {
    const user = await loadUser(request);
    response.setHeader("Cache-Control", "no-store");
    response.json({ user });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/signup", authLimiter, async (request, response, next) => {
  const body = request.body || {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const inviteCode = typeof body.inviteCode === "string" ? body.inviteCode.trim() : "";
  const rawPhone = typeof body.whatsappPhone === "string" ? body.whatsappPhone : "";
  const whatsappPhone = normalizePhone(rawPhone);
  const whatsappOptIn = body.whatsappOptIn === true;

  if (name.length < 2 || name.length > 100) {
    return response.status(400).json({ error: "Enter your name (2–100 characters)." });
  }
  if (!validEmail(email)) {
    return response.status(400).json({ error: "Enter a valid email address." });
  }
  if (password.length < 10 || password.length > 128) {
    return response.status(400).json({ error: "Choose a password between 10 and 128 characters." });
  }
  if (inviteCode.length < 12 || inviteCode.length > 128) {
    return response.status(400).json({ error: "Enter the individual invitation code supplied by the committee." });
  }
  if (rawPhone.trim() && !whatsappPhone) {
    return response.status(400).json({ error: "Enter the mobile number in international format, including the +country code." });
  }
  if (whatsappOptIn && !whatsappPhone) {
    return response.status(400).json({ error: "Add a valid international mobile number to receive WhatsApp alerts." });
  }

  const client = await pool.connect();
  let transactionOpen = false;
  try {
    await client.query("BEGIN");
    transactionOpen = true;
    const inviteResult = await client.query(
      `SELECT id FROM resident_invites
       WHERE code_hash = $1 AND redeemed_at IS NULL AND expires_at > NOW()
       FOR UPDATE`,
      [digest(inviteCode)],
    );
    if (inviteResult.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionOpen = false;
      return response.status(400).json({ error: "That invitation code is invalid, expired, or already used." });
    }

    const userId = randomUUID();
    const passwordHash = await hashPassword(password);
    const userResult = await client.query(
      `INSERT INTO users (id, name, email, password_hash, whatsapp_phone, whatsapp_opt_in, whatsapp_opted_in_at)
       VALUES ($1, $2, $3, $4, $5, $6, CASE WHEN $6 THEN NOW() ELSE NULL END)
       RETURNING id, name, email, role`,
      [userId, name, email, passwordHash, whatsappPhone, whatsappOptIn],
    );
    const user = userResult.rows[0];
    await client.query(
      "UPDATE resident_invites SET redeemed_by = $1, redeemed_at = NOW() WHERE id = $2",
      [user.id, inviteResult.rows[0].id],
    );
    const sessionToken = await createSession(user.id, client);
    await client.query("COMMIT");
    transactionOpen = false;
    setSessionCookie(response, sessionToken);
    response.setHeader("Cache-Control", "no-store");
    return response.status(201).json({ user });
  } catch (error) {
    if (transactionOpen) await client.query("ROLLBACK");
    if (error.code === "23505") {
      return response.status(409).json({ error: "An account already exists for that email address." });
    }
    return next(error);
  } finally {
    client.release();
  }
});

app.post("/api/auth/login", authLimiter, async (request, response, next) => {
  const email = typeof request.body?.email === "string" ? request.body.email.trim().toLowerCase() : "";
  const password = typeof request.body?.password === "string" ? request.body.password : "";
  if (!validEmail(email) || password.length === 0 || password.length > 128) {
    return response.status(400).json({ error: "Enter your email address and password." });
  }

  try {
    const result = await pool.query(
      `SELECT id, name, email, role, password_hash
       FROM users
       WHERE LOWER(email) = $1 AND is_active = TRUE`,
      [email],
    );
    const account = result.rows[0];
    if (!account || !(await verifyPassword(password, account.password_hash))) {
      return response.status(401).json({ error: "Email or password not recognized." });
    }
    const sessionToken = await createSession(account.id);
    setSessionCookie(response, sessionToken);
    response.setHeader("Cache-Control", "no-store");
    return response.json({
      user: { id: account.id, name: account.name, email: account.email, role: account.role },
    });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/auth/logout", async (request, response, next) => {
  const token = readSessionToken(request);
  clearSessionCookie(response);
  try {
    if (token) {
      await pool.query("DELETE FROM auth_sessions WHERE token_hash = $1", [digest(token)]);
    }
    return response.status(204).end();
  } catch (error) {
    return next(error);
  }
});

app.get("/api/notices", requireAuthenticated, async (_request, response, next) => {
  try {
    const result = await pool.query(
      `SELECT id, category, to_char(published_at, 'DD Mon YYYY') AS date, title, summary
       FROM notices
       WHERE is_published = TRUE
       ORDER BY published_at DESC, created_at DESC
       LIMIT 50`,
    );
    response.setHeader("Cache-Control", "private, no-store");
    response.json({ notices: result.rows });
  } catch (error) {
    next(error);
  }
});

app.post("/api/admin/invites", requireAuthenticated, requireAdmin, async (request, response, next) => {
  const code = randomBytes(24).toString("base64url");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  try {
    await pool.query(
      "INSERT INTO resident_invites (id, code_hash, expires_at, created_by) VALUES ($1, $2, $3, $4)",
      [randomUUID(), digest(code), expiresAt, request.user.id],
    );
    return response.status(201).json({ code, expiresAt });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/admin/notices", requireAuthenticated, requireAdmin, async (request, response, next) => {
  const body = request.body || {};
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "";
  const summary = typeof body.summary === "string" ? body.summary.trim() : "";
  if (title.length < 4 || title.length > 160) {
    return response.status(400).json({ error: "Enter a notice title between 4 and 160 characters." });
  }
  if (category.length < 2 || category.length > 60) {
    return response.status(400).json({ error: "Enter a notice category between 2 and 60 characters." });
  }
  if (summary.length < 10 || summary.length > 1000) {
    return response.status(400).json({ error: "Enter a notice summary between 10 and 1,000 characters." });
  }

  const client = await pool.connect();
  let transactionOpen = false;
  try {
    await client.query("BEGIN");
    transactionOpen = true;
    const noticeResult = await client.query(
      `INSERT INTO notices (id, category, title, summary, created_by)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, category, to_char(published_at, 'DD Mon YYYY') AS date, title, summary`,
      [randomUUID(), category, title, summary, request.user.id],
    );
    let queuedRecipients = 0;
    if (whatsAppIsConfigured()) {
      const queueResult = await client.query(
        `INSERT INTO notice_notifications (notice_id, user_id)
         SELECT $1, id
         FROM users
         WHERE is_active = TRUE AND whatsapp_opt_in = TRUE AND whatsapp_phone IS NOT NULL
         ON CONFLICT (notice_id, user_id) DO NOTHING`,
        [noticeResult.rows[0].id],
      );
      queuedRecipients = queueResult.rowCount;
    }
    await client.query("COMMIT");
    transactionOpen = false;
    if (queuedRecipients > 0) void processWhatsAppQueue();
    return response.status(201).json({
      notice: noticeResult.rows[0],
      notifications: {
        status: !whatsAppIsConfigured() ? "not_configured" : queuedRecipients > 0 ? "queued" : "no_opted_in_residents",
        recipients: queuedRecipients,
      },
    });
  } catch (error) {
    if (transactionOpen) await client.query("ROLLBACK");
    return next(error);
  } finally {
    client.release();
  }
});

app.post("/api/inquiries", async (request, response, next) => {
  const { name, email, subject, message } = request.body || {};
  const cleanName = typeof name === "string" ? name.trim() : "";
  const cleanEmail = typeof email === "string" ? email.trim() : "";
  const cleanSubject = typeof subject === "string" ? subject.trim() : "";
  const cleanMessage = typeof message === "string" ? message.trim() : "";

  if (cleanName.length < 2 || cleanName.length > 100) {
    return response.status(400).json({ error: "Please enter a name between 2 and 100 characters." });
  }
  if (!validEmail(cleanEmail)) {
    return response.status(400).json({ error: "Please enter a valid email address." });
  }
  if (cleanSubject.length < 2 || cleanSubject.length > 120 || cleanMessage.length < 10 || cleanMessage.length > 3000) {
    return response.status(400).json({ error: "Please add a subject and a message between 10 and 3,000 characters." });
  }

  try {
    await pool.query(
      "INSERT INTO inquiries (name, email, subject, message) VALUES ($1, $2, $3, $4)",
      [cleanName, cleanEmail, cleanSubject, cleanMessage],
    );
    return response.status(201).json({ received: true });
  } catch (error) {
    return next(error);
  }
});

app.use((error, _request, response, _next) => {
  console.error("API request failed:", error.message);
  if (error.type === "entity.parse.failed") {
    return response.status(400).json({ error: "The request body must be valid JSON." });
  }
  if (error.type === "entity.too.large") {
    return response.status(413).json({ error: "The request is too large." });
  }
  if (["ECONNREFUSED", "ETIMEDOUT", "ENOTFOUND", "28P01", "3D000", "57P03"].includes(error.code)) {
    return response.status(503).json({ error: "The community service is unavailable because PostgreSQL could not be reached or configured. Check DATABASE_URL, create the database, and try again." });
  }
  return response.status(500).json({ error: "The community service could not complete this request. Please try again later." });
});

const currentFile = fileURLToPath(import.meta.url);
const currentDirectory = path.dirname(currentFile);
const distDirectory = path.resolve(currentDirectory, "../dist");
if (process.env.NODE_ENV === "production") {
  app.use(express.static(distDirectory));
  app.get("*", (_request, response) => response.sendFile(path.join(distDirectory, "index.html")));
}

const notificationTimer = setInterval(() => {
  void processWhatsAppQueue();
}, 30000);
notificationTimer.unref();

app.listen(port, () => {
  console.log(`Solacia community API listening on http://localhost:${port}`);
});
