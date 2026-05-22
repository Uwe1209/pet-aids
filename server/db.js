import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const dataDir = path.join(process.cwd(), "server", "data");
fs.mkdirSync(dataDir, { recursive: true });

export const db = new DatabaseSync(path.join(dataDir, "petaid.db"));

const json = (value) => JSON.stringify(value ?? null);
const parseJson = (value, fallback = null) => {
  if (value == null || value === "") return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

export function initializeDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role TEXT NOT NULL,
      username TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password TEXT NOT NULL,
      fullName TEXT NOT NULL,
      specialty TEXT
    );

    CREATE TABLE IF NOT EXISTS pets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      name TEXT NOT NULL,
      species TEXT NOT NULL,
      age INTEGER NOT NULL,
      weight REAL NOT NULL,
      conditions TEXT NOT NULL DEFAULT '[]',
      FOREIGN KEY (userId) REFERENCES accounts(id)
    );

    CREATE TABLE IF NOT EXISTS emergency_cases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      species TEXT NOT NULL,
      severity TEXT NOT NULL,
      symptoms TEXT NOT NULL,
      description TEXT NOT NULL,
      guideId INTEGER,
      videoId INTEGER,
      quizId INTEGER
    );

    CREATE TABLE IF NOT EXISTS content (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      createdAt TEXT NOT NULL,
      status TEXT NOT NULL,
      submittedBy INTEGER,
      reviewedBy INTEGER,
      reviewNote TEXT,
      archived INTEGER NOT NULL DEFAULT 0,
      summary TEXT,
      audience TEXT,
      videoUrl TEXT,
      duration TEXT,
      transcript TEXT,
      topic TEXT,
      passingScore INTEGER,
      FOREIGN KEY (submittedBy) REFERENCES accounts(id),
      FOREIGN KEY (reviewedBy) REFERENCES accounts(id)
    );

    CREATE TABLE IF NOT EXISTS instruction_steps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guideId INTEGER NOT NULL,
      stepOrder INTEGER NOT NULL,
      description TEXT NOT NULL,
      warning TEXT,
      imageHint TEXT,
      FOREIGN KEY (guideId) REFERENCES content(id)
    );

    CREATE TABLE IF NOT EXISTS quiz_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quizId INTEGER NOT NULL,
      questionText TEXT NOT NULL,
      options TEXT NOT NULL,
      correctAnswer TEXT NOT NULL,
      explanation TEXT NOT NULL,
      FOREIGN KEY (quizId) REFERENCES content(id)
    );

    CREATE TABLE IF NOT EXISTS quiz_results (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER NOT NULL,
      quizId INTEGER NOT NULL,
      score INTEGER NOT NULL,
      total INTEGER NOT NULL,
      passed INTEGER NOT NULL,
      attemptedAt TEXT NOT NULL,
      answers TEXT NOT NULL,
      FOREIGN KEY (userId) REFERENCES accounts(id),
      FOREIGN KEY (quizId) REFERENCES content(id)
    );
  `);

  const count = db.prepare("SELECT COUNT(*) AS count FROM accounts").get().count;
  if (count === 0) seedDatabase();
}

function seedDatabase() {
  const insertAccount = db.prepare(`
    INSERT INTO accounts (role, username, email, password, fullName, specialty)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  insertAccount.run("User", "maya", "maya@example.com", "demo123", "Maya Tan", null);
  insertAccount.run("Administrator", "admin", "admin@petaid.local", "demo123", "Ari Content Admin", null);
  insertAccount.run("VeterinaryExpert", "vet", "vet@petaid.local", "demo123", "Dr. Lina Wong", "Emergency and small animal care");

  const userId = db.prepare("SELECT id FROM accounts WHERE username = 'maya'").get().id;
  const adminId = db.prepare("SELECT id FROM accounts WHERE username = 'admin'").get().id;
  const vetId = db.prepare("SELECT id FROM accounts WHERE username = 'vet'").get().id;

  const insertPet = db.prepare(`
    INSERT INTO pets (userId, name, species, age, weight, conditions)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertPet.run(userId, "Biscuit", "Dog", 4, 12.5, json(["Sensitive stomach"]));
  insertPet.run(userId, "Miso", "Cat", 2, 4.1, json(["Indoor only"]));

  const insertContent = db.prepare(`
    INSERT INTO content
      (type, title, description, createdAt, status, submittedBy, reviewedBy, reviewNote, summary, audience, videoUrl, duration, transcript, topic, passingScore)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const now = new Date().toISOString();
  insertContent.run(
    "guide",
    "Choking First Aid",
    "Step-by-step actions for pets showing signs of airway obstruction.",
    now,
    "approved",
    adminId,
    vetId,
    "Approved for emergency guidance.",
    "Keep the pet calm, check breathing, and use species-appropriate airway support.",
    "Dog and cat owners",
    null,
    null,
    null,
    null,
    null
  );
  const chokingGuideId = db.prepare("SELECT last_insert_rowid() AS id").get().id;

  insertContent.run(
    "video",
    "How to Check Breathing Safely",
    "A short visual guide for observing breathing and gum color.",
    now,
    "approved",
    adminId,
    vetId,
    "Clear and suitable for owners.",
    null,
    null,
    "https://www.youtube.com/embed/5WJ4TnPDTnk",
    "3 min",
    "Demonstrates safe observation without placing fingers inside the mouth.",
    null,
    null
  );
  const breathingVideoId = db.prepare("SELECT last_insert_rowid() AS id").get().id;

  insertContent.run(
    "quiz",
    "Emergency Readiness Quiz",
    "Checks whether owners know the safest first response during urgent pet symptoms.",
    now,
    "approved",
    adminId,
    vetId,
    "Questions are safe and clear.",
    null,
    null,
    null,
    null,
    null,
    "Emergency response basics",
    2
  );
  const readinessQuizId = db.prepare("SELECT last_insert_rowid() AS id").get().id;

  insertContent.run(
    "guide",
    "Heatstroke Stabilization",
    "Immediate steps for suspected heatstroke while preparing for veterinary care.",
    now,
    "pending",
    adminId,
    null,
    null,
    "Move the pet to a cool area and begin controlled cooling.",
    "Dog owners",
    null,
    null,
    null,
    null,
    null
  );

  const insertStep = db.prepare(`
    INSERT INTO instruction_steps (guideId, stepOrder, description, warning, imageHint)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertStep.run(chokingGuideId, 1, "Check whether the pet can breathe, cough, or cry before touching the mouth.", "Do not place fingers blindly into the throat.", "breathing check");
  insertStep.run(chokingGuideId, 2, "If safe, open the mouth and remove only objects you can clearly see and grasp.", "Stop if the pet panics or bites.", "mouth inspection");
  insertStep.run(chokingGuideId, 3, "Contact an emergency veterinary clinic immediately and continue monitoring breathing.", "Emergency guidance does not replace veterinary treatment.", "clinic call");

  const insertQuestion = db.prepare(`
    INSERT INTO quiz_questions (quizId, questionText, options, correctAnswer, explanation)
    VALUES (?, ?, ?, ?, ?)
  `);
  insertQuestion.run(readinessQuizId, "What should you do before giving first-aid during choking?", json(["Check breathing and visible obstruction", "Give food", "Pour water into the mouth"]), "Check breathing and visible obstruction", "Owners should assess breathing and only remove visible objects safely.");
  insertQuestion.run(readinessQuizId, "Who must approve medical content before publication?", json(["Veterinary expert", "Any pet owner", "The quiz result"]), "Veterinary expert", "The system requires veterinary verification before users rely on medical content.");
  insertQuestion.run(readinessQuizId, "What is PetAid designed to replace?", json(["It does not replace veterinary care", "Emergency clinics", "Professional diagnosis"]), "It does not replace veterinary care", "PetAid provides guidance and education, not diagnosis or treatment.");

  const insertCase = db.prepare(`
    INSERT INTO emergency_cases (title, species, severity, symptoms, description, guideId, videoId, quizId)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertCase.run("Choking or airway blockage", "Dog, Cat", "critical", "gagging,coughing,pawing at mouth,blue gums,breathing trouble", "Possible airway obstruction requiring calm assessment and urgent veterinary help.", chokingGuideId, breathingVideoId, readinessQuizId);
  insertCase.run("Suspected heatstroke", "Dog, Rabbit", "critical", "panting,collapse,hot body,drooling,weakness", "High temperature emergency that needs controlled cooling and urgent care.", null, breathingVideoId, readinessQuizId);
  insertCase.run("Minor paw bleeding", "Dog, Cat", "moderate", "bleeding,limping,paw cut,licking paw", "Small wound guidance for cleaning, pressure, and deciding when to visit a clinic.", chokingGuideId, null, readinessQuizId);
}

export function accountForClient(account) {
  if (!account) return null;
  const { password, ...safe } = account;
  return safe;
}

export function contentForClient(row) {
  if (!row) return null;
  return {
    ...row,
    archived: Boolean(row.archived)
  };
}

export { json, parseJson };
