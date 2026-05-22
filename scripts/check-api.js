const base = "http://127.0.0.1:4000";
const serverModule = await import("../server/index.js");

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
await wait(500);

async function request(path, options = {}) {
  const response = await fetch(`${base}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const body = await response.json();
  if (!response.ok) {
    throw new Error(`${path} failed: ${response.status} ${JSON.stringify(body)}`);
  }
  return body;
}

const login = await request("/api/auth/login", {
  method: "POST",
  body: JSON.stringify({ username: "maya", password: "demo123" })
});

const auth = { Authorization: `Bearer ${login.token}` };
await request("/api/auth/me", { headers: auth });
await request("/api/pets", { headers: auth });
const cases = await request("/api/emergency-cases?q=choking", { headers: auth });
if (!cases.cases.length) throw new Error("Expected seeded emergency cases.");
const quizId = cases.cases[0].quizId;
const quiz = await request(`/api/quizzes/${quizId}`, { headers: auth });
const answers = Object.fromEntries(quiz.questions.map((question) => [question.id, question.options[0]]));
await request(`/api/quizzes/${quizId}/attempts`, {
  method: "POST",
  headers: auth,
  body: JSON.stringify({ answers })
});
await request("/api/quiz-results", { headers: auth });
console.log("API smoke checks passed.");
await new Promise((resolve) => serverModule.server.close(resolve));
