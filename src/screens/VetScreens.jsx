import React, { useEffect, useState } from "react";
import { Stethoscope } from "lucide-react";
import { api } from "../api.js";
import { Badge, Btn, Card, PH, Stat, Table } from "../components/ui.jsx";

export function VetDashboard({ ctx }) {
  return (
    <>
      <PH title="Veterinary Dashboard" sub="Review medical content submitted by administrators" />
      <div className="stats3"><Stat label="Pending review" value="4" sub="Requires attention" /><Stat label="Approved" value="18" sub="Published content" /><Stat label="Rejected" value="2" sub="Returned to admin" /></div>
      <Card className="flowCard"><Stethoscope size={28} /><div><h2>Medical content safety comes first</h2><p>Open the pending review queue to approve, reject, or request revision before owners can see new guidance.</p></div><Btn onClick={() => ctx.navigate("vet_pending")}>Review pending</Btn></Card>
    </>
  );
}

export function VetPending({ ctx }) {
  const [items, setItems] = useState([]);
  const load = () => api("/content?status=pending").then((d) => setItems(d.content));
  useEffect(() => { load(); }, []);

  async function decide(id, status) {
    await api(`/content/${id}/status`, { method: "PATCH", body: JSON.stringify({ status, reviewNote: `Marked ${status} by veterinary expert.` }) });
    load();
    ctx.toast(`Content ${status}.`);
  }

  return (
    <>
      <PH title="Pending Review" sub="Approve or return medical content" />
      <div className="resultGrid">
        {items.map((item) => (
          <Card key={item.id} className="resultCard">
            <Badge type={item.type}>{item.type}</Badge>
            <h2>{item.title}</h2>
            <p>{item.description}</p>
            <div className="buttonRow"><Btn size="sm" onClick={() => decide(item.id, "approved")}>Approve</Btn><Btn size="sm" variant="danger" onClick={() => decide(item.id, "rejected")}>Reject</Btn><Btn size="sm" variant="ghost" onClick={() => decide(item.id, "revision")}>Request revision</Btn></div>
          </Card>
        ))}
      </div>
    </>
  );
}

export function VetList({ status }) {
  const [items, setItems] = useState([]);
  useEffect(() => { api(`/content?status=${status}`).then((d) => setItems(d.content)); }, [status]);
  return (
    <>
      <PH title={status === "approved" ? "Approved" : "Rejected"} sub={`Content marked ${status} by veterinary experts`} />
      <Card>
        <Table headers={["Title", "Type", "Status"]} rows={items.map((item) => [<strong>{item.title}</strong>, <Badge type={item.type}>{item.type}</Badge>, <Badge type={item.status}>{item.status}</Badge>])} />
      </Card>
    </>
  );
}
