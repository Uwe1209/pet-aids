import React, { useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Film,
  LogIn,
  PawPrint,
  Search,
  Shield,
  ShieldCheck,
  Stethoscope,
  User,
  Users
} from "lucide-react";
import { roleMeta } from "../config/roles.jsx";
import { Badge, Btn, Card, Field, Icon, Input } from "../components/ui.jsx";
import { TopNav } from "../layout/TopNav.jsx";

export function PublicRouter({ ctx }) {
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
