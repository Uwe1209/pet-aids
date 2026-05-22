import React from "react";
import { LogOut, PawPrint } from "lucide-react";
import { roleMeta } from "../config/roles.jsx";
import { Btn, Icon } from "../components/ui.jsx";

export function TopNav({ ctx, publicLinks = false }) {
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
