import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { api } from "./api.js";
import { apiRoleToUi, roleMeta } from "./config/roles.jsx";
import { TopNav } from "./layout/TopNav.jsx";
import { Sidebar } from "./layout/Sidebar.jsx";
import { PublicRouter } from "./screens/PublicScreens.jsx";
import {
  OwnerDashboard,
  OwnerGuide,
  OwnerPets,
  OwnerProfile,
  OwnerQuizList,
  OwnerQuizTake,
  OwnerSearch,
  OwnerVideos
} from "./screens/OwnerScreens.jsx";
import { AdminContent, AdminDashboard, AdminUsers } from "./screens/AdminScreens.jsx";
import { VetDashboard, VetList, VetPending } from "./screens/VetScreens.jsx";

function renderScreen(ctx) {
  const s = ctx.screen;
  if (s === "po_dashboard") return <OwnerDashboard ctx={ctx} />;
  if (s === "po_profile") return <OwnerProfile ctx={ctx} />;
  if (s === "po_pets") return <OwnerPets ctx={ctx} />;
  if (s === "po_search") return <OwnerSearch ctx={ctx} />;
  if (s === "po_guide") return <OwnerGuide ctx={ctx} />;
  if (s === "po_videos") return <OwnerVideos />;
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

export default function App() {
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
      {!account ? (
        <PublicRouter ctx={ctx} />
      ) : (
        <>
          <TopNav ctx={ctx} />
          <div className="appLayout">
            <Sidebar ctx={ctx} />
            <main className="content screenIn">{renderScreen(ctx)}</main>
          </div>
        </>
      )}
    </div>
  );
}
