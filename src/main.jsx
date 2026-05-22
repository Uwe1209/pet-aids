import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Edit,
  Film,
  LayoutDashboard,
  LogIn,
  LogOut,
  PawPrint,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Stethoscope,
  Trash2,
  User,
  Users,
  XCircle
} from "lucide-react";
import "./styles.css";

const API = "/api";
const roleMeta = {
  owner: { label: "Pet Owner", apiRole: "User", dash: "po_dashboard", username: "maya", icon: PawPrint },
  admin: { label: "Admin", apiRole: "Administrator", dash: "admin_dashboard", username: "admin", icon: Shield },
  vet: { label: "Vet Expert", apiRole: "VeterinaryExpert", dash: "vet_dashboard", username: "vet", icon: Stethoscope }
};

async function api(path, options = {}) {
  const token = localStorage.getItem("petaid-token");
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || "Request failed.");
  return body;
}

function apiRoleToUi(role) {
  return role === "Administrator" ? "admin" : role === "VeterinaryExpert" ? "vet" : "owner";
}

function App() {
  const [account, setAccount] = useState(null);
  const [screen, setScreen] = useState("home");
  const [params, setParams] = useState({});
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!localStorage.getItem("petaid-token")) return;
    api("/auth/me")
      .then(({ account }) => {
        const role = apiRoleToUi(account.role);
        setAccount({ ...account, uiRole: role });
        setScreen(roleMeta[role].dash);
      })
      .catch(() => localStorage.removeItem("petaid-token"));
  }, []);

  const ctx = useMemo(() => ({
    account,
    screen,
    params,
    notice,
    navigate: (next, nextParams = {}) => { setScreen(next); setParams(nextParams); window.scrollTo({ top: 0, behavior: "smooth" }); },
    login: async (role) => {
      const data = await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username: roleMeta[role].username, password: "demo123" })
      });
      localStorage.setItem("petaid-token", data.token);
      setAccount({ ...data.account, uiRole: role });
      setScreen(roleMeta[role].dash);
      setNotice(`Logged in as ${roleMeta[role].label}.`);
    },
    register: async (form) => {
      const data = await api("/auth/register", { method: "POST", body: JSON.stringify(form) });
      localStorage.setItem("petaid-token", data.token);
      setAccount({ ...data.account, uiRole: "owner" });
      setScreen("po_dashboard");
      setNotice("Account created.");
    },
    logout: async () => {
      try { await api("/auth/logout", { method: "POST" }); } catch {}
      localStorage.removeItem("petaid-token");
      setAccount(null);
      setScreen("home");
    },
    toast: setNotice
  }), [account, screen, params, notice]);

  return (
    <div className="app" data-role={account?.uiRole || "owner"}>
      {notice && <div className="toast"><CheckCircle2 size={16} />{notice}<button onClick={() => setNotice("")}><XCircle size={16} /></button></div>}
      {!account ? <PublicRouter ctx={ctx} /> : <PrivateRouter ctx={ctx} />}
    </div>
  );
}

function Icon({ icon: IconCmp, size = 18 }) {
  return <IconCmp size={size} strokeWidth={2.1} />;
}

function Btn({ children, variant = "primary", size = "md", onClick, disabled, fullWidth, type = "button" }) {
  return <button type={type} disabled={disabled} onClick={onClick} className={`btn ${variant} ${size} ${fullWidth ? "full" : ""}`}>{children}</button>;
}

function Badge({ type = "gray", children }) {
  return <span className={`badge ${type}`}>{children}</span>;
}

function Card({ children, className = "", onClick }) {
  return <div className={`card ${onClick ? "hover" : ""} ${className}`} onClick={onClick}>{children}</div>;
}

function Field({ label, children }) {
  return <label className="field"><span>{label}</span>{children}</label>;
}

function Input(props) {
  return <input {...props} />;
}

function Select(props) {
  return <select {...props} />;
}

function PH({ title, sub, action }) {
  return <div className="pageHead"><div><h1>{title}</h1>{sub && <p>{sub}</p>}</div>{action}</div>;
}

function TopNav({ ctx, publicLinks = false }) {
  const role = ctx.account?.uiRole;
  const meta = role ? roleMeta[role] : null;
  return (
    <nav className="topNav">
      <button className="wordmark" onClick={() => ctx.navigate(meta?.dash || "home")}>
        <PawPrint size={20} />
        <strong>PetAid</strong>
        {meta && <span>{meta.label}</span>}
      </button>
      {publicLinks && <div className="navLinks"><button>Home</button><button>About</button><button>Contact</button></div>}
      <div className="navActions">
        {ctx.account ? (
          <>
            <span className="navUser"><Icon icon={meta.icon} size={15} />{ctx.account.fullName}</span>
            <Btn variant="navGhost" size="sm" onClick={ctx.logout}><LogOut size={14} />Log out</Btn>
          </>
        ) : (
          <>
            <Btn variant="navGhost" size="sm" onClick={() => ctx.navigate("login")}>Log in</Btn>
            <Btn variant="white" size="sm" onClick={() => ctx.navigate("register")}>Register</Btn>
          </>
        )}
      </div>
    </nav>
  );
}

function PublicRouter({ ctx }) {
  if (ctx.screen === "login") return <LoginScreen ctx={ctx} />;
  if (ctx.screen === "register") return <RegisterScreen ctx={ctx} />;
  return <HomeScreen ctx={ctx} />;
}

function HomeScreen({ ctx }) {
  return (
    <div className="publicPage">
      <TopNav ctx={ctx} publicLinks />
      <section className="homeHero">
        <span className="heroPill">Your pet's safety, always within reach</span>
        <h1>First-aid help for<br />your pets, <em>anytime</em></h1>
        <p>Trusted first-aid guides, vet-approved videos, and knowledge quizzes for dogs, cats, rabbits, hamsters and more.</p>
        <div className="heroActions">
          <Btn size="lg" onClick={() => ctx.navigate("login")}><Search size={18} />Search Emergency</Btn>
          <Btn variant="outline" size="lg" onClick={() => ctx.navigate("login")}><BookOpen size={18} />Browse Guides</Btn>
        </div>
        <div className="trustRow">
          <span><ShieldCheck size={15} />Vet-verified content</span>
          <span><Clock size={15} />Always available</span>
          <span><Users size={15} />10,000+ pet owners</span>
        </div>
      </section>
      <section className="features">
        <h2>Everything you need for pet emergencies</h2>
        <div className="featureGrid">
          {[
            [BookOpen, "First-aid Guides", "Clear step-by-step instructions for common pet emergencies.", "green"],
            [Film, "Educational Videos", "Watch vet-approved videos to learn proper pet care techniques.", "purple"],
            [ClipboardCheck, "Knowledge Quizzes", "Test your knowledge and gain confidence for real emergencies.", "amber"],
            [PawPrint, "Pet Profiles", "Keep records of your pets for faster, personalised guidance.", "blue"]
          ].map(([icon, title, desc, tone]) => (
            <Card key={title} className="featureCard" onClick={() => ctx.navigate("login")}>
              <div className={`featureIcon ${tone}`}><Icon icon={icon} size={21} /></div>
              <strong>{title}</strong>
              <p>{desc}</p>
            </Card>
          ))}
        </div>
      </section>
      <section className="cta">
        <h2>Ready to protect your pets?</h2>
        <p>Join thousands of pet owners who trust PetAid in emergencies.</p>
        <div><Btn variant="white" size="lg" onClick={() => ctx.navigate("register")}>Create free account</Btn><Btn variant="navGhost" size="lg" onClick={() => ctx.navigate("login")}>Log in</Btn></div>
      </section>
    </div>
  );
}

function LoginScreen({ ctx }) {
  const [selectedRole, setSelectedRole] = useState("owner");
  const [error, setError] = useState("");
  const roles = [
    ["owner", "Pet Owner", PawPrint, "Access guides, videos & quizzes"],
    ["admin", "Administrator", Shield, "Manage content & users"],
    ["vet", "Vet Expert", Stethoscope, "Review & approve content"]
  ];
  async function login() {
    setError("");
    try { await ctx.login(selectedRole); } catch (err) { setError(err.message); }
  }
  return (
    <div className="authPage">
      <TopNav ctx={ctx} />
      <div className="authWrap">
        <Card className="authCard">
          <div className="authTitle"><div className="pawBox"><PawPrint size={22} /></div><h1>Welcome back</h1><p>Log in to access your PetAid account</p></div>
          <span className="formLabel">Logging in as</span>
          <div className="rolePicker">
            {roles.map(([key, label, icon, desc]) => (
              <button key={key} className={selectedRole === key ? "active" : ""} onClick={() => setSelectedRole(key)} title={desc}>
                <Icon icon={icon} /><span>{label}</span>
              </button>
            ))}
          </div>
          <div className="formStack">
            <Field label="Email address"><Input type="email" defaultValue="john@email.com" /></Field>
            <Field label="Password"><Input type="password" defaultValue="password" /></Field>
            <button className="linkBtn">Forgot password?</button>
          </div>
          {error && <p className="error">{error}</p>}
          <Btn fullWidth size="lg" onClick={login}><LogIn size={17} />Log in as {roles.find((r) => r[0] === selectedRole)[1]}</Btn>
          <p className="authSwitch">Don't have an account? <button onClick={() => ctx.navigate("register")}>Register free</button></p>
        </Card>
      </div>
    </div>
  );
}

function RegisterScreen({ ctx }) {
  const [form, setForm] = useState({ firstName: "", lastName: "", email: "", password: "", confirm: "", phone: "" });
  const [error, setError] = useState("");
  async function submit() {
    setError("");
    if (form.password.length < 8) return setError("Password must be at least 8 characters");
    if (form.password !== form.confirm) return setError("Passwords do not match");
    try {
      await ctx.register({
        username: form.email.split("@")[0] || `owner${Date.now()}`,
        email: form.email,
        password: form.password,
        fullName: `${form.firstName} ${form.lastName}`.trim()
      });
    } catch (err) { setError(err.message); }
  }
  return (
    <div className="authPage">
      <TopNav ctx={ctx} />
      <div className="authWrap">
        <Card className="authCard wide">
          <div className="authTitle"><h1>Create your account</h1><p>Join PetAid to access personalised first-aid content</p></div>
          <div className="formGrid">
            <Field label="First name"><Input placeholder="John" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></Field>
            <Field label="Last name"><Input placeholder="Doe" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></Field>
          </div>
          <div className="formStack">
            <Field label="Email address"><Input type="email" placeholder="john@email.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Password"><Input type="password" placeholder="Min. 8 characters" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
            <Field label="Confirm password"><Input type="password" placeholder="Re-enter password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} /></Field>
            <Field label="Phone number (optional)"><Input type="tel" placeholder="+60 12 345 6789" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          </div>
          {error && <p className="error">{error}</p>}
          <Btn fullWidth size="lg" onClick={submit}><User size={17} />Create account</Btn>
          <p className="authSwitch">Already have an account? <button onClick={() => ctx.navigate("login")}>Log in</button></p>
        </Card>
      </div>
    </div>
  );
}

const sidebarDefs = {
  owner: [
    ["Dashboard", LayoutDashboard, "po_dashboard"], ["My Profile", User, "po_profile"], ["My Pets", PawPrint, "po_pets"],
    "div", ["Search Emergency", Search, "po_search"], ["First-aid Guides", BookOpen, "po_guide"], ["Videos", Film, "po_videos"], ["Quizzes", ClipboardCheck, "po_quiz_list"]
  ],
  admin: [
    "Overview", ["Dashboard", LayoutDashboard, "admin_dashboard"], "Content", ["Manage Guides", BookOpen, "admin_content", { ctype: "guides" }], ["Manage Videos", Film, "admin_content", { ctype: "videos" }], ["Manage Quizzes", ClipboardCheck, "admin_content", { ctype: "quizzes" }], "Users", ["Manage Users", Users, "admin_users"]
  ],
  vet: [
    "Overview", ["Dashboard", LayoutDashboard, "vet_dashboard"], "Review", ["Pending Review", Clock, "vet_pending", null, "4"], ["Approved", CheckCircle2, "vet_approved"], ["Rejected", XCircle, "vet_rejected"]
  ]
};

function PrivateRouter({ ctx }) {
  const role = ctx.account.uiRole;
  return (
    <>
      <TopNav ctx={ctx} />
      <div className="appLayout">
        <aside className="sidebar">
          {sidebarDefs[role].map((item, index) => {
            if (item === "div") return <hr key={index} />;
            if (typeof item === "string") return <div className="sideSection" key={item}>{item}</div>;
            const [label, icon, target, targetParams, badge] = item;
            const active = ctx.screen === target && (!targetParams?.ctype || ctx.params.ctype === targetParams.ctype);
            return <button key={`${label}${index}`} className={active ? "active" : ""} onClick={() => ctx.navigate(target, targetParams || {})}><Icon icon={icon} size={17} />{label}{badge && <span>{badge}</span>}</button>;
          })}
        </aside>
        <main className="content screenIn">
          {renderScreen(ctx)}
        </main>
      </div>
    </>
  );
}

function renderScreen(ctx) {
  const s = ctx.screen;
  if (s === "po_dashboard") return <OwnerDashboard ctx={ctx} />;
  if (s === "po_profile") return <OwnerProfile ctx={ctx} />;
  if (s === "po_pets") return <OwnerPets ctx={ctx} />;
  if (s === "po_search") return <OwnerSearch ctx={ctx} />;
  if (s === "po_guide") return <OwnerGuide ctx={ctx} />;
  if (s === "po_videos") return <OwnerVideos ctx={ctx} />;
  if (s === "po_quiz_list") return <OwnerQuizList ctx={ctx} />;
  if (s === "po_quiz_take") return <OwnerQuizTake ctx={ctx} />;
  if (s === "admin_dashboard") return <AdminDashboard ctx={ctx} />;
  if (s === "admin_content") return <AdminContent ctx={ctx} />;
  if (s === "admin_users") return <AdminUsers />;
  if (s === "vet_dashboard") return <VetDashboard ctx={ctx} />;
  if (s === "vet_pending") return <VetPending ctx={ctx} />;
  if (s === "vet_approved") return <VetList status="approved" />;
  if (s === "vet_rejected") return <VetList status="rejected" />;
  return <OwnerDashboard ctx={ctx} />;
}

function OwnerDashboard({ ctx }) {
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

function HeaderLine({ title, action }) {
  return <div className="headerLine"><h2>{title}</h2>{action}</div>;
}

function Stat({ label, value, sub }) {
  return <Card className="stat"><span>{label}</span><strong>{value}</strong><p>{sub}</p></Card>;
}

function OwnerProfile({ ctx }) {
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

function OwnerPets({ ctx }) {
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

function OwnerSearch({ ctx }) {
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

function OwnerGuide({ ctx }) {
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

function OwnerVideos() {
  const [videos, setVideos] = useState([]);
  useEffect(() => { api("/content?type=video").then((d) => setVideos(d.content)); }, []);
  return <><PH title="Videos" sub="Vet-approved first-aid demonstrations" /><div className="resultGrid">{videos.map((v) => <Card key={v.id} className="videoCard"><div className="videoThumb"><Film size={28} /></div><h2>{v.title}</h2><p>{v.description}</p><Badge type="video">{v.duration || "3 min"}</Badge></Card>)}</div></>;
}

function OwnerQuizList({ ctx }) {
  const [quizzes, setQuizzes] = useState([]);
  useEffect(() => { api("/content?type=quiz").then((d) => setQuizzes(d.content)); }, []);
  return <><PH title="Quizzes" sub="Test your pet first-aid knowledge" /><div className="resultGrid">{quizzes.map((quiz) => <Card key={quiz.id} className="resultCard" onClick={() => ctx.navigate("po_quiz_take", { quizId: quiz.id })}><Badge type="quiz">Quiz</Badge><h2>{quiz.title}</h2><p>{quiz.description}</p><Btn size="sm">Start quiz</Btn></Card>)}</div></>;
}

function OwnerQuizTake({ ctx }) {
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

function AdminDashboard({ ctx }) {
  return <><PH title="Admin Dashboard" sub="Manage first-aid content and platform users" /><div className="stats3"><Stat label="Guides" value="6" sub="4 published" /><Stat label="Videos" value="4" sub="2 pending" /><Stat label="Quizzes" value="4" sub="1 draft" /></div><div className="quickGrid">{[["Add new guide", BookOpen, "guides"], ["Add new video", Film, "videos"], ["Add new quiz", ClipboardCheck, "quizzes"], ["Manage users", Users, null]].map(([label, icon, ctype]) => <Card key={label} className="quickCard" onClick={() => ctype ? ctx.navigate("admin_content", { ctype }) : ctx.navigate("admin_users")}><div className="featureIcon purple"><Icon icon={icon} /></div><strong>{label}</strong></Card>)}</div></>;
}

function AdminContent({ ctx }) {
  const ctype = ctx.params.ctype || "guides";
  const type = ctype === "guides" ? "guide" : ctype === "videos" ? "video" : "quiz";
  const label = ctype === "guides" ? "Guides" : ctype === "videos" ? "Videos" : "Quizzes";
  const [items, setItems] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: "", description: "" });
  const load = () => api(`/content?type=${type}`).then((d) => setItems(d.content));
  useEffect(() => { load(); }, [type]);
  async function create() {
    await api("/content", { method: "POST", body: JSON.stringify({ type, title: form.title, description: form.description, summary: form.description, steps: type === "guide" ? [{ description: form.description }] : [], questions: type === "quiz" ? [{ questionText: "Is PetAid a replacement for vet care?", options: ["No", "Yes"], correctAnswer: "No", explanation: "It is educational first-aid guidance." }] : [] }) });
    setShowAdd(false); setForm({ title: "", description: "" }); load(); ctx.toast(`${label.slice(0, -1)} submitted for verification.`);
  }
  return <><PH title={`Manage ${label}`} sub={`Create, edit and archive ${label.toLowerCase()}`} action={<Btn onClick={() => setShowAdd(true)}><Plus size={16} />Add new {label.slice(0, -1).toLowerCase()}</Btn>} />{showAdd && <Card className="formCard"><h2>Add new {label.slice(0, -1).toLowerCase()}</h2><Field label="Title"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field><Field label="Description"><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field><div className="buttonRow"><Btn onClick={create}>Save content</Btn><Btn variant="ghost" onClick={() => setShowAdd(false)}>Cancel</Btn></div></Card>}<Card><Table headers={["Title", "Type", "Status", "Actions"]} rows={items.map((item) => [<strong>{item.title}</strong>, <Badge type={item.type}>{item.type}</Badge>, <Badge type={item.status}>{item.status}</Badge>, <div className="rowBtns"><IconButton icon={Edit} /><IconButton icon={Trash2} danger onClick={() => api(`/content/${item.id}/status`, { method: "PATCH", body: JSON.stringify({ status: "archived" }) }).then(load)} /></div>])} /></Card></>;
}

function AdminUsers() {
  return <><PH title="Manage Users" sub="View registered pet owners, administrators and vet experts" /><Card><Table headers={["Name", "Role", "Email", "Status"]} rows={[["John Doe", <Badge type="owner">Pet Owner</Badge>, "john@email.com", <Badge type="approved">Active</Badge>], ["Ari Content Admin", <Badge type="admin">Admin</Badge>, "admin@petaid.local", <Badge type="approved">Active</Badge>], ["Dr. Lina Wong", <Badge type="vet">Vet Expert</Badge>, "vet@petaid.local", <Badge type="approved">Active</Badge>]]} /></Card></>;
}

function VetDashboard({ ctx }) {
  return <><PH title="Veterinary Dashboard" sub="Review medical content submitted by administrators" /><div className="stats3"><Stat label="Pending review" value="4" sub="Requires attention" /><Stat label="Approved" value="18" sub="Published content" /><Stat label="Rejected" value="2" sub="Returned to admin" /></div><Card className="flowCard"><Stethoscope size={28} /><div><h2>Medical content safety comes first</h2><p>Open the pending review queue to approve, reject, or request revision before owners can see new guidance.</p></div><Btn onClick={() => ctx.navigate("vet_pending")}>Review pending</Btn></Card></>;
}

function VetPending({ ctx }) {
  const [items, setItems] = useState([]);
  const load = () => api("/content?status=pending").then((d) => setItems(d.content));
  useEffect(() => { load(); }, []);
  async function decide(id, status) { await api(`/content/${id}/status`, { method: "PATCH", body: JSON.stringify({ status, reviewNote: `Marked ${status} by veterinary expert.` }) }); load(); ctx.toast(`Content ${status}.`); }
  return <><PH title="Pending Review" sub="Approve or return medical content" /><div className="resultGrid">{items.map((item) => <Card key={item.id} className="resultCard"><Badge type={item.type}>{item.type}</Badge><h2>{item.title}</h2><p>{item.description}</p><div className="buttonRow"><Btn size="sm" onClick={() => decide(item.id, "approved")}>Approve</Btn><Btn size="sm" variant="danger" onClick={() => decide(item.id, "rejected")}>Reject</Btn><Btn size="sm" variant="ghost" onClick={() => decide(item.id, "revision")}>Request revision</Btn></div></Card>)}</div></>;
}

function VetList({ status }) {
  const [items, setItems] = useState([]);
  useEffect(() => { api(`/content?status=${status}`).then((d) => setItems(d.content)); }, [status]);
  return <><PH title={status === "approved" ? "Approved" : "Rejected"} sub={`Content marked ${status} by veterinary experts`} /><Card><Table headers={["Title", "Type", "Status"]} rows={items.map((item) => [<strong>{item.title}</strong>, <Badge type={item.type}>{item.type}</Badge>, <Badge type={item.status}>{item.status}</Badge>])} /></Card></>;
}

function Table({ headers, rows }) {
  return <div className="tableWrap"><table><thead><tr>{headers.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody></table>{!rows.length && <p className="empty">No records found.</p>}</div>;
}

function IconButton({ icon: IconCmp, title, danger, onClick = () => {} }) {
  return <button title={title} className={`iconBtn ${danger ? "danger" : ""}`} onClick={onClick}><IconCmp size={15} /></button>;
}

createRoot(document.getElementById("root")).render(<App />);
