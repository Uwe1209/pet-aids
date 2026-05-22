import React, { useEffect, useState } from "react";
import { BookOpen, ClipboardCheck, Edit, Film, PawPrint, Plus, Search, Trash2 } from "lucide-react";
import { api } from "../api.js";
import { Badge, Btn, Card, Field, HeaderLine, Icon, IconButton, Input, PH, Select, Stat, Table } from "../components/ui.jsx";

export function OwnerDashboard({ ctx }) {
  const [pets, setPets] = useState([]);
  useEffect(() => { api("/pets").then((d) => setPets(d.pets)); }, []);
  return (
    <>
      <PH title={`Welcome back, ${ctx.account.fullName.split(" ")[0]} 👋`} sub="Here's a summary of your activity" />
      <div className="stats3"><Stat label="My pets" value={pets.length || 2} sub="Mochi & Biscuit" /><Stat label="Guides viewed" value="5" sub="This month" /><Stat label="Quizzes completed" value="3" sub="Best score: 80%" /></div>
      <div className="dashGrid">
        <section><HeaderLine title="My Pets" action={<Btn variant="light" size="sm" onClick={() => ctx.navigate("po_pets")}>Manage</Btn>} /><div className="petTiles">{["Mochi", "Biscuit"].map((name, i) => <Card key={name} className="petTile" onClick={() => ctx.navigate("po_pets")}><div><PawPrint size={18} /></div><strong>{name}</strong><p>{i ? "Dog · 5 yrs" : "Cat · 3 yrs"}</p></Card>)}<Card className="petTile add" onClick={() => ctx.navigate("po_pets")}><div><Plus size={18} /></div><p>Add a pet</p></Card></div></section>
        <section><HeaderLine title="Recent Activity" /><div className="activityList">{[["Viewed: What to do if your dog is choking", "First-aid guide", "2 hours ago", BookOpen, "po_guide"], ["Completed: Cat Emergency Basics Quiz", "Score: 8/10", "Yesterday", ClipboardCheck, "po_quiz_list"], ["Watched: How to handle a rabbit seizure", "Educational video", "3 days ago", Film, "po_videos"]].map(([title, sub, time, icon, dest]) => <button key={title} onClick={() => ctx.navigate(dest)}><span><Icon icon={icon} size={15} /></span><div><strong>{title}</strong><p>{sub}</p></div><em>{time}</em></button>)}</div></section>
      </div>
      <HeaderLine title="Quick Access" /><div className="quickGrid">{[["Search Emergency", Search, "po_search", "red"], ["First-aid Guides", BookOpen, "po_guide", "green"], ["Watch Videos", Film, "po_videos", "purple"], ["Take a Quiz", ClipboardCheck, "po_quiz_list", "amber"]].map(([label, icon, dest, tone]) => <Card key={label} className="quickCard" onClick={() => ctx.navigate(dest)}><div className={`featureIcon ${tone}`}><Icon icon={icon} /></div><strong>{label}</strong></Card>)}</div>
    </>
  );
}

export function OwnerProfile({ ctx }) {
  const [saved, setSaved] = useState(false);
  const [first, ...last] = ctx.account.fullName.split(" ");
  return (
    <>
      <PH title="My Profile" sub="Manage your personal information" />
      <div className="narrow">
        <div className="profileHead"><div>{ctx.account.fullName.split(" ").map((n) => n[0]).join("").slice(0, 2)}</div><section><strong>{ctx.account.fullName}</strong><p>{ctx.account.email}</p><Badge type="owner">Pet Owner</Badge></section></div>
        <Card className="formCard"><h2>Personal information</h2><div className="formGrid"><Field label="First name"><Input defaultValue={first} /></Field><Field label="Last name"><Input defaultValue={last.join(" ")} /></Field></div><Field label="Email address"><Input type="email" defaultValue={ctx.account.email} /></Field><Field label="Phone number"><Input type="tel" defaultValue="+60 12 345 6789" /></Field></Card>
        <Card className="formCard"><h2>Change password</h2><Field label="Current password"><Input type="password" placeholder="Enter current password" /></Field><div className="formGrid"><Field label="New password"><Input type="password" placeholder="Min. 8 characters" /></Field><Field label="Confirm new password"><Input type="password" placeholder="Re-enter" /></Field></div></Card>
        <div className="buttonRow"><Btn onClick={() => setSaved(true)}>{saved ? "Saved!" : "Save changes"}</Btn><Btn variant="ghost">Cancel</Btn></div>
      </div>
    </>
  );
}

export function OwnerPets({ ctx }) {
  const [pets, setPets] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", species: "", breed: "", age: "", weight: "", notes: "" });
  const load = () => api("/pets").then((d) => setPets(d.pets));
  useEffect(() => { load(); }, []);
  async function save() {
    await api("/pets", { method: "POST", body: JSON.stringify({ name: form.name, species: form.species, age: Number(String(form.age).match(/\d+/)?.[0] || 1), weight: Number(String(form.weight).match(/[\d.]+/)?.[0] || 1), conditions: form.notes ? [form.notes] : [] }) });
    setShowForm(false); setForm({ name: "", species: "", breed: "", age: "", weight: "", notes: "" }); load(); ctx.toast("Pet saved.");
  }
  async function remove(id) { await api(`/pets/${id}`, { method: "DELETE" }); load(); }
  return (
    <>
      <PH title="My Pets" sub="Manage your pet profiles" action={<Btn onClick={() => setShowForm(true)}><Plus size={16} />Add pet</Btn>} />
      <Card><Table headers={["Name", "Species", "Breed", "Age", "Weight", "Actions"]} rows={pets.map((p) => [<strong>{p.name}</strong>, p.species, p.conditions?.[0] || "Mixed", `${p.age} years`, `${p.weight} kg`, <div className="rowBtns"><IconButton icon={Edit} title="Edit" /><IconButton icon={Trash2} title="Delete" danger onClick={() => remove(p.id)} /></div>])} /></Card>
      {showForm && <Card className="formCard below"><h2>Add new pet</h2><div className="formGrid"><Field label="Pet name"><Input placeholder="e.g. Fluffy" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field><Field label="Species"><Select value={form.species} onChange={(e) => setForm({ ...form, species: e.target.value })}><option value="">Select species</option>{["Dog", "Cat", "Rabbit", "Hamster", "Bird", "Other"].map((s) => <option key={s}>{s}</option>)}</Select></Field><Field label="Breed"><Input placeholder="e.g. Labrador" value={form.breed} onChange={(e) => setForm({ ...form, breed: e.target.value })} /></Field><Field label="Age"><Input placeholder="e.g. 2 years" value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} /></Field><Field label="Weight (kg)"><Input type="number" placeholder="e.g. 5.5" value={form.weight} onChange={(e) => setForm({ ...form, weight: e.target.value })} /></Field><Field label="Medical notes (optional)"><Input placeholder="Any allergies or conditions" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></Field></div><div className="buttonRow"><Btn onClick={save}>Save pet</Btn><Btn variant="ghost" onClick={() => setShowForm(false)}>Cancel</Btn></div></Card>}
    </>
  );
}

export function OwnerSearch({ ctx }) {
  const [q, setQ] = useState("");
  const [cases, setCases] = useState([]);
  useEffect(() => { search(""); }, []);
  async function search(query = q) { const d = await api(`/emergency-cases?q=${encodeURIComponent(query)}`); setCases(d.cases); }
  return (
    <>
      <PH title="Search Emergency" sub="Find first-aid information by symptom, species or keyword" />
      <Card className="searchPanel"><Search size={18} /><Input placeholder="Search choking, heatstroke, wound..." value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && search()} /><Btn onClick={() => search()}>Search</Btn></Card>
      <div className="resultGrid">{cases.map((item) => <Card key={item.id} className="resultCard" onClick={() => ctx.navigate("po_guide", { guideId: item.guideId })}><div><Badge type={item.severity}>{item.severity}</Badge><Badge type="green">{item.species}</Badge></div><h2>{item.title}</h2><p>{item.description}</p><small>{item.symptoms}</small></Card>)}</div>
    </>
  );
}

export function OwnerGuide({ ctx }) {
  const [guide, setGuide] = useState(null);
  useEffect(() => {
    const id = ctx.params.guideId || 1;
    api(`/guides/${id}`).then(setGuide).catch(() => api("/emergency-cases?q=choking").then((d) => api(`/guides/${d.cases[0].guideId}`).then(setGuide)));
  }, [ctx.params.guideId]);
  if (!guide) return <PH title="First-aid Guides" sub="Loading verified guide..." />;
  return (
    <>
      <PH title="First-aid Guides" sub="Step-by-step guidance verified by veterinary experts" />
      <Card className="guideHero"><div><Badge type="critical">Critical</Badge><Badge type="approved">Verified by vet</Badge></div><h2>{guide.guide.title}</h2><p>{guide.guide.description}</p><small>3 min read</small></Card>
      <div className="steps">{guide.steps.map((step) => <Card key={step.id} className="stepCard"><span>{step.stepOrder}</span><div><h3>{step.description}</h3>{step.warning && <p>{step.warning}</p>}</div></Card>)}</div>
    </>
  );
}

export function OwnerVideos() {
  const [videos, setVideos] = useState([]);
  useEffect(() => { api("/content?type=video").then((d) => setVideos(d.content)); }, []);
  return <><PH title="Videos" sub="Vet-approved first-aid demonstrations" /><div className="resultGrid">{videos.map((v) => <Card key={v.id} className="videoCard"><div className="videoThumb"><Film size={28} /></div><h2>{v.title}</h2><p>{v.description}</p><Badge type="video">{v.duration || "3 min"}</Badge></Card>)}</div></>;
}

export function OwnerQuizList({ ctx }) {
  const [quizzes, setQuizzes] = useState([]);
  useEffect(() => { api("/content?type=quiz").then((d) => setQuizzes(d.content)); }, []);
  return <><PH title="Quizzes" sub="Test your pet first-aid knowledge" /><div className="resultGrid">{quizzes.map((quiz) => <Card key={quiz.id} className="resultCard" onClick={() => ctx.navigate("po_quiz_take", { quizId: quiz.id })}><Badge type="quiz">Quiz</Badge><h2>{quiz.title}</h2><p>{quiz.description}</p><Btn size="sm">Start quiz</Btn></Card>)}</div></>;
}

export function OwnerQuizTake({ ctx }) {
  const [quiz, setQuiz] = useState(null);
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  useEffect(() => { api(`/quizzes/${ctx.params.quizId}`).then(setQuiz); }, [ctx.params.quizId]);
  if (!quiz) return <PH title="Quiz" sub="Loading questions..." />;
  const q = quiz.questions[idx];
  async function next() {
    if (idx < quiz.questions.length - 1) return setIdx(idx + 1);
    const data = await api(`/quizzes/${ctx.params.quizId}/attempts`, { method: "POST", body: JSON.stringify({ answers }) });
    setResult(data.result);
  }
  if (result) return <><PH title="Quiz Result" sub={quiz.quiz.title} /><Card className="resultSummary"><strong>{result.score}/{result.total}</strong><p>{result.passed ? "Great work. You passed." : "Review the guide and try again."}</p><Btn onClick={() => ctx.navigate("po_quiz_list")}>Back to quizzes</Btn></Card></>;
  return <><PH title={quiz.quiz.title} sub={`Question ${idx + 1} of ${quiz.questions.length}`} /><Card className="quizCard"><h2>{q.questionText}</h2>{q.options.map((opt) => <button key={opt} className={answers[q.id] === opt ? "selected" : ""} onClick={() => setAnswers({ ...answers, [q.id]: opt })}>{opt}</button>)}<Btn onClick={next} disabled={!answers[q.id]}>{idx < quiz.questions.length - 1 ? "Next" : "Submit"}</Btn></Card></>;
}
