import express from "express";
import { accountForClient, contentForClient, db, initializeDatabase, json, parseJson } from "./db.js";

initializeDatabase();

const app = express();
const port = process.env.PORT || 4000;
const sessions = new Map();

app.use(express.json());

function makeToken(accountId) {
  const token = `${accountId}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  sessions.set(token, accountId);
  return token;
}

function getAccount(req) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  const accountId = token ? sessions.get(token) : null;
  if (!accountId) return null;
  return db.prepare("SELECT * FROM accounts WHERE id = ?").get(accountId);
}

function requireAuth(req, res, next) {
  const account = getAccount(req);
  if (!account) return res.status(401).json({ message: "Please log in first." });
  req.account = account;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.account.role)) {
      return res.status(403).json({ message: "This action is not available for your role." });
    }
    next();
  };
}

app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  const account = db.prepare("SELECT * FROM accounts WHERE username = ? OR email = ?").get(username, username);
  if (!account || account.password !== password) {
    return res.status(401).json({ message: "Invalid username or password." });
  }
  const token = makeToken(account.id);
  res.json({ token, account: accountForClient(account) });
});

app.post("/api/auth/register", (req, res) => {
  const { username, email, password, fullName } = req.body;
  if (!username || !email || !password || !fullName) {
    return res.status(400).json({ message: "All registration fields are required." });
  }
  try {
    const result = db.prepare(`
      INSERT INTO accounts (role, username, email, password, fullName, specialty)
      VALUES ('User', ?, ?, ?, ?, null)
    `).run(username.trim(), email.trim(), password, fullName.trim());
    const account = db.prepare("SELECT * FROM accounts WHERE id = ?").get(result.lastInsertRowid);
    const token = makeToken(account.id);
    res.status(201).json({ token, account: accountForClient(account) });
  } catch {
    res.status(409).json({ message: "Username or email already exists." });
  }
});

app.post("/api/auth/logout", requireAuth, (req, res) => {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (token) sessions.delete(token);
  res.json({ ok: true });
});

app.get("/api/auth/me", requireAuth, (req, res) => {
  res.json({ account: accountForClient(req.account) });
});

app.get("/api/pets", requireAuth, requireRole("User"), (req, res) => {
  const pets = db.prepare("SELECT * FROM pets WHERE userId = ? ORDER BY id DESC").all(req.account.id)
    .map((pet) => ({ ...pet, conditions: parseJson(pet.conditions, []) }));
  res.json({ pets });
});

app.post("/api/pets", requireAuth, requireRole("User"), (req, res) => {
  const { name, species, age, weight, conditions = [] } = req.body;
  if (!name || !species || Number(age) < 0 || Number(weight) <= 0) {
    return res.status(400).json({ message: "Pet name, species, age, and weight are required." });
  }
  const result = db.prepare(`
    INSERT INTO pets (userId, name, species, age, weight, conditions)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(req.account.id, name.trim(), species.trim(), Number(age), Number(weight), json(conditions));
  const pet = db.prepare("SELECT * FROM pets WHERE id = ?").get(result.lastInsertRowid);
  res.status(201).json({ pet: { ...pet, conditions: parseJson(pet.conditions, []) } });
});

app.put("/api/pets/:id", requireAuth, requireRole("User"), (req, res) => {
  const { name, species, age, weight, conditions = [] } = req.body;
  const pet = db.prepare("SELECT * FROM pets WHERE id = ? AND userId = ?").get(req.params.id, req.account.id);
  if (!pet) return res.status(404).json({ message: "Pet not found." });
  db.prepare(`
    UPDATE pets SET name = ?, species = ?, age = ?, weight = ?, conditions = ?
    WHERE id = ? AND userId = ?
  `).run(name, species, Number(age), Number(weight), json(conditions), req.params.id, req.account.id);
  res.json({ ok: true });
});

app.delete("/api/pets/:id", requireAuth, requireRole("User"), (req, res) => {
  db.prepare("DELETE FROM pets WHERE id = ? AND userId = ?").run(req.params.id, req.account.id);
  res.json({ ok: true });
});

app.get("/api/emergency-cases", requireAuth, requireRole("User"), (req, res) => {
  const query = String(req.query.q || "").toLowerCase();
  const species = String(req.query.species || "").toLowerCase();
  let cases = db.prepare("SELECT * FROM emergency_cases ORDER BY severity, title").all();
  cases = cases.filter((item) => {
    const haystack = `${item.title} ${item.species} ${item.severity} ${item.symptoms} ${item.description}`.toLowerCase();
    const matchesQuery = !query || haystack.includes(query);
    const matchesSpecies = !species || item.species.toLowerCase().includes(species);
    return matchesQuery && matchesSpecies;
  });
  res.json({ cases });
});

app.get("/api/emergency-cases/:id", requireAuth, requireRole("User"), (req, res) => {
  const item = db.prepare("SELECT * FROM emergency_cases WHERE id = ?").get(req.params.id);
  if (!item) return res.status(404).json({ message: "Emergency case not found." });
  res.json({ case: item });
});

app.get("/api/content", requireAuth, (req, res) => {
  const { status, type } = req.query;
  const content = db.prepare("SELECT * FROM content WHERE archived = 0 ORDER BY createdAt DESC").all()
    .map(contentForClient)
    .filter((item) => !status || item.status === status)
    .filter((item) => !type || item.type === type)
    .filter((item) => req.account.role !== "User" || item.status === "approved");
  res.json({ content });
});

app.post("/api/content", requireAuth, requireRole("Administrator"), (req, res) => {
  const { type, title, description, summary, audience, videoUrl, duration, transcript, topic, passingScore, steps = [], questions = [] } = req.body;
  if (!["guide", "video", "quiz"].includes(type) || !title || !description) {
    return res.status(400).json({ message: "Content type, title, and description are required." });
  }
  const result = db.prepare(`
    INSERT INTO content
      (type, title, description, createdAt, status, submittedBy, summary, audience, videoUrl, duration, transcript, topic, passingScore)
    VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(type, title, description, new Date().toISOString(), req.account.id, summary ?? null, audience ?? null, videoUrl ?? null, duration ?? null, transcript ?? null, topic ?? null, passingScore ? Number(passingScore) : null);

  const contentId = Number(result.lastInsertRowid);
  const insertStep = db.prepare("INSERT INTO instruction_steps (guideId, stepOrder, description, warning, imageHint) VALUES (?, ?, ?, ?, ?)");
  steps.filter((step) => step.description).forEach((step, index) => insertStep.run(contentId, index + 1, step.description, step.warning || null, step.imageHint || null));
  const insertQuestion = db.prepare("INSERT INTO quiz_questions (quizId, questionText, options, correctAnswer, explanation) VALUES (?, ?, ?, ?, ?)");
  questions.filter((question) => question.questionText).forEach((question) => insertQuestion.run(contentId, question.questionText, json(question.options || []), question.correctAnswer || "", question.explanation || ""));
  const content = db.prepare("SELECT * FROM content WHERE id = ?").get(contentId);
  res.status(201).json({ content: contentForClient(content) });
});

app.put("/api/content/:id", requireAuth, requireRole("Administrator"), (req, res) => {
  const item = db.prepare("SELECT * FROM content WHERE id = ?").get(req.params.id);
  if (!item) return res.status(404).json({ message: "Content not found." });
  const { title, description, summary, audience, videoUrl, duration, transcript, topic, passingScore } = req.body;
  db.prepare(`
    UPDATE content
    SET title = ?, description = ?, summary = ?, audience = ?, videoUrl = ?, duration = ?, transcript = ?, topic = ?, passingScore = ?, status = 'pending', reviewNote = null, reviewedBy = null
    WHERE id = ?
  `).run(title, description, summary ?? null, audience ?? null, videoUrl ?? null, duration ?? null, transcript ?? null, topic ?? null, passingScore ? Number(passingScore) : null, req.params.id);
  res.json({ ok: true });
});

app.patch("/api/content/:id/status", requireAuth, requireRole("Administrator", "VeterinaryExpert"), (req, res) => {
  const { status, reviewNote } = req.body;
  if (!["pending", "approved", "rejected", "revision", "archived"].includes(status)) {
    return res.status(400).json({ message: "Invalid status." });
  }
  const archived = status === "archived" ? 1 : 0;
  const reviewedBy = req.account.role === "VeterinaryExpert" ? req.account.id : null;
  db.prepare("UPDATE content SET status = ?, archived = ?, reviewedBy = COALESCE(?, reviewedBy), reviewNote = ? WHERE id = ?")
    .run(status, archived, reviewedBy, reviewNote || null, req.params.id);
  res.json({ ok: true });
});

app.get("/api/guides/:id", requireAuth, (req, res) => {
  const guide = db.prepare("SELECT * FROM content WHERE id = ? AND type = 'guide'").get(req.params.id);
  if (!guide || (req.account.role === "User" && guide.status !== "approved")) return res.status(404).json({ message: "Guide not found." });
  const steps = db.prepare("SELECT * FROM instruction_steps WHERE guideId = ? ORDER BY stepOrder").all(req.params.id);
  res.json({ guide: contentForClient(guide), steps });
});

app.get("/api/videos/:id", requireAuth, (req, res) => {
  const video = db.prepare("SELECT * FROM content WHERE id = ? AND type = 'video'").get(req.params.id);
  if (!video || (req.account.role === "User" && video.status !== "approved")) return res.status(404).json({ message: "Video not found." });
  res.json({ video: contentForClient(video) });
});

app.get("/api/quizzes/:id", requireAuth, (req, res) => {
  const quiz = db.prepare("SELECT * FROM content WHERE id = ? AND type = 'quiz'").get(req.params.id);
  if (!quiz || (req.account.role === "User" && quiz.status !== "approved")) return res.status(404).json({ message: "Quiz not found." });
  const questions = db.prepare("SELECT * FROM quiz_questions WHERE quizId = ? ORDER BY id").all(req.params.id)
    .map((question) => ({ ...question, options: parseJson(question.options, []), correctAnswer: req.account.role === "User" ? undefined : question.correctAnswer }));
  res.json({ quiz: contentForClient(quiz), questions });
});

app.post("/api/quizzes/:id/attempts", requireAuth, requireRole("User"), (req, res) => {
  const quiz = db.prepare("SELECT * FROM content WHERE id = ? AND type = 'quiz' AND status = 'approved'").get(req.params.id);
  if (!quiz) return res.status(404).json({ message: "Quiz not found." });
  const questions = db.prepare("SELECT * FROM quiz_questions WHERE quizId = ? ORDER BY id").all(req.params.id)
    .map((question) => ({ ...question, options: parseJson(question.options, []) }));
  const answers = req.body?.answers || {};
  const reviewed = questions.map((question) => {
    const selected = answers[question.id] || "";
    return {
      id: question.id,
      questionText: question.questionText,
      selected,
      correctAnswer: question.correctAnswer,
      explanation: question.explanation,
      correct: selected === question.correctAnswer
    };
  });
  const score = reviewed.filter((item) => item.correct).length;
  const total = questions.length;
  const passed = score >= Number(quiz.passingScore || total);
  const result = db.prepare(`
    INSERT INTO quiz_results (userId, quizId, score, total, passed, attemptedAt, answers)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(req.account.id, req.params.id, score, total, passed ? 1 : 0, new Date().toISOString(), json(reviewed));
  res.status(201).json({ result: { id: result.lastInsertRowid, score, total, passed, answers: reviewed } });
});

app.get("/api/quiz-results", requireAuth, requireRole("User"), (req, res) => {
  const results = db.prepare(`
    SELECT quiz_results.*, content.title
    FROM quiz_results
    JOIN content ON content.id = quiz_results.quizId
    WHERE quiz_results.userId = ?
    ORDER BY attemptedAt DESC
  `).all(req.account.id).map((result) => ({ ...result, passed: Boolean(result.passed), answers: parseJson(result.answers, []) }));
  res.json({ results });
});

export const server = app.listen(port, () => {
  console.log(`PetAid API listening on http://127.0.0.1:${port}`);
});

export { app };
