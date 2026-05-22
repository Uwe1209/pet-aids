import React from "react";
import {
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Film,
  LayoutDashboard,
  PawPrint,
  Search,
  User,
  Users,
  XCircle
} from "lucide-react";
import { Icon } from "../components/ui.jsx";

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

export function Sidebar({ ctx }) {
  const role = ctx.account.uiRole;
  return (
    <aside className="sidebar">
      {sidebarDefs[role].map((item, index) => {
        if (item === "div") return <hr key={index} />;
        if (typeof item === "string") return <div className="sideSection" key={`${item}${index}`}>{item}</div>;
        const [label, icon, target, targetParams, badge] = item;
        const active = ctx.screen === target && (!targetParams?.ctype || ctx.params.ctype === targetParams.ctype);
        return (
          <button key={`${label}${index}`} className={active ? "active" : ""} onClick={() => ctx.navigate(target, targetParams || {})}>
            <Icon icon={icon} size={17} />{label}{badge && <span>{badge}</span>}
          </button>
        );
      })}
    </aside>
  );
}
