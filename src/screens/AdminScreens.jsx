import React, { useEffect, useState } from "react";
import { BookOpen, ClipboardCheck, Edit, Film, Plus, Trash2, Users } from "lucide-react";
import { api } from "../api.js";
import { Badge, Btn, Card, Field, Icon, IconButton, Input, PH, Stat, Table } from "../components/ui.jsx";

export function AdminDashboard({ ctx }) {
  return (
    <>
      <PH title="Admin Dashboard" sub="Manage first-aid content and platform users" />
      <div className="stats3"><Stat label="Guides" value="6" sub="4 published" /><Stat label="Videos" value="4" sub="2 pending" /><Stat label="Quizzes" value="4" sub="1 draft" /></div>
      <div className="quickGrid">
        {[
          ["Add new guide", BookOpen, "guides"],
          ["Add new video", Film, "videos"],
          ["Add new quiz", ClipboardCheck, "quizzes"],
          ["Manage users", Users, null]
        ].map(([label, icon, ctype]) => (
          <Card key={label} className="quickCard" onClick={() => ctype ? ctx.navigate("admin_content", { ctype }) : ctx.navigate("admin_users")}>
            <div className="featureIcon purple"><Icon icon={icon} /></div><strong>{label}</strong>
          </Card>
        ))}
      </div>
    </>
  );
}

export function AdminContent({ ctx }) {
  const ctype = ctx.params.ctype || "guides";
  const type = ctype === "guides" ? "guide" : ctype === "videos" ? "video" : "quiz";
  const label = ctype === "guides" ? "Guides" : ctype === "videos" ? "Videos" : "Quizzes";
  const [items, setItems] = useState([]);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({ title: "", description: "" });
  const load = () => api(`/content?type=${type}`).then((d) => setItems(d.content));
  useEffect(() => { load(); }, [type]);

  async function create() {
    await api("/content", {
      method: "POST",
      body: JSON.stringify({
        type,
        title: form.title,
        description: form.description,
        summary: form.description,
        steps: type === "guide" ? [{ description: form.description }] : [],
        questions: type === "quiz" ? [{ questionText: "Is PetAid a replacement for vet care?", options: ["No", "Yes"], correctAnswer: "No", explanation: "It is educational first-aid guidance." }] : []
      })
    });
    setShowAdd(false);
    setForm({ title: "", description: "" });
    load();
    ctx.toast(`${label.slice(0, -1)} submitted for verification.`);
  }

  return (
    <>
      <PH title={`Manage ${label}`} sub={`Create, edit and archive ${label.toLowerCase()}`} action={<Btn onClick={() => setShowAdd(true)}><Plus size={16} />Add new {label.slice(0, -1).toLowerCase()}</Btn>} />
      {showAdd && (
        <Card className="formCard">
          <h2>Add new {label.slice(0, -1).toLowerCase()}</h2>
          <Field label="Title"><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
          <Field label="Description"><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <div className="buttonRow"><Btn onClick={create}>Save content</Btn><Btn variant="ghost" onClick={() => setShowAdd(false)}>Cancel</Btn></div>
        </Card>
      )}
      <Card>
        <Table
          headers={["Title", "Type", "Status", "Actions"]}
          rows={items.map((item) => [
            <strong>{item.title}</strong>,
            <Badge type={item.type}>{item.type}</Badge>,
            <Badge type={item.status}>{item.status}</Badge>,
            <div className="rowBtns"><IconButton icon={Edit} /><IconButton icon={Trash2} danger onClick={() => api(`/content/${item.id}/status`, { method: "PATCH", body: JSON.stringify({ status: "archived" }) }).then(load)} /></div>
          ])}
        />
      </Card>
    </>
  );
}

export function AdminUsers() {
  return (
    <>
      <PH title="Manage Users" sub="View registered pet owners, administrators and vet experts" />
      <Card>
        <Table
          headers={["Name", "Role", "Email", "Status"]}
          rows={[
            ["John Doe", <Badge type="owner">Pet Owner</Badge>, "john@email.com", <Badge type="approved">Active</Badge>],
            ["Ari Content Admin", <Badge type="admin">Admin</Badge>, "admin@petaid.local", <Badge type="approved">Active</Badge>],
            ["Dr. Lina Wong", <Badge type="vet">Vet Expert</Badge>, "vet@petaid.local", <Badge type="approved">Active</Badge>]
          ]}
        />
      </Card>
    </>
  );
}
