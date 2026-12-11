import { useCallback, useMemo, useState } from "react";
import type { Lang, User } from "./types";
import { AppCtx, type AppState, type Route } from "./context";
import { DICTS, LANG_LABEL } from "./i18n";
import { DEMO_MODE } from "./services/api";
import { DEMO_USERS } from "./data/seed";
import Login from "./pages/Login";
import { CitizenDashboard, History, NewRequest } from "./pages/Citizen";
import RequestView from "./pages/RequestView";
import { CaseQueue, CaseReview, LegalLibrary } from "./pages/Specialist";
import { AuditLog, UsersAdmin } from "./pages/Admin";

const HOME: Record<User["role"], Route> = {
  citizen: { name: "dashboard" },
  specialist: { name: "cases" },
  admin: { name: "users" },
};

/** Demo deep links, e.g. ?as=specialist&page=case&id=REQ-1042&lang=ru (demo mode only). */
function initialFromUrl(): { user: User | null; route: Route | null; lang: Lang | null } {
  if (!DEMO_MODE) return { user: null, route: null, lang: null };
  const p = new URLSearchParams(window.location.search);
  const u = DEMO_USERS.find((x) => x.role === p.get("as"));
  const user = u ? { id: u.id, fullName: u.fullName, email: u.email, role: u.role } : null;
  const page = p.get("page");
  const id = p.get("id") ?? "";
  const route = (page ? (id ? { name: page, id } : { name: page }) : user ? HOME[user.role] : null) as Route | null;
  return { user, route, lang: (p.get("lang") as Lang) || null };
}
const INIT = initialFromUrl();

export default function App() {
  const [user, setUser] = useState<User | null>(INIT.user);
  const [lang, setLang] = useState<Lang>(() => INIT.lang || (localStorage.getItem("aij-lang") as Lang) || "en");
  const [route, setRoute] = useState<Route>(INIT.route ?? { name: "dashboard" });
  const [toasts, setToasts] = useState<{ id: number; msg: string }[]>([]);

  const changeLang = (l: Lang) => {
    setLang(l);
    localStorage.setItem("aij-lang", l);
  };
  const go = useCallback((r: Route) => {
    setRoute(r);
    window.scrollTo(0, 0);
  }, []);
  const toast = useCallback((msg: string) => {
    const id = Date.now() + Math.random();
    setToasts((ts) => [...ts, { id, msg }]);
    setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 3500);
  }, []);

  const state = useMemo<AppState | null>(
    () => (user ? { user, lang, t: DICTS[lang], setLang: changeLang, go, toast } : null),
    [user, lang, go, toast],
  );

  if (!user || !state)
    return (
      <Login
        lang={lang}
        setLang={changeLang}
        onLogin={(u) => {
          setUser(u);
          setRoute(HOME[u.role]);
        }}
      />
    );

  const t = state.t;
  const nav: { route: Route; label: string; icon: string }[] =
    user.role === "citizen"
      ? [
          { route: { name: "dashboard" }, label: t.navDashboard, icon: "⌂" },
          { route: { name: "new" }, label: t.navNewRequest, icon: "+" },
          { route: { name: "history" }, label: t.navHistory, icon: "☰" },
          { route: { name: "library" }, label: t.navLibrary, icon: "§" },
        ]
      : user.role === "specialist"
        ? [
            { route: { name: "cases" }, label: t.navCases, icon: "☰" },
            { route: { name: "library" }, label: t.navLibrary, icon: "§" },
          ]
        : [
            { route: { name: "users" }, label: t.navUsers, icon: "👥" },
            { route: { name: "audit" }, label: t.navAudit, icon: "⎙" },
          ];

  const roleLabel = user.role === "citizen" ? t.citizen : user.role === "specialist" ? t.specialist : t.admin;

  let page: JSX.Element;
  switch (route.name) {
    case "new":
      page = <NewRequest />;
      break;
    case "history":
      page = <History />;
      break;
    case "request":
      page = <RequestView id={route.id} />;
      break;
    case "library":
      page = <LegalLibrary />;
      break;
    case "cases":
      page = <CaseQueue />;
      break;
    case "case":
      page = <CaseReview id={route.id} />;
      break;
    case "users":
      page = <UsersAdmin />;
      break;
    case "audit":
      page = <AuditLog />;
      break;
    default:
      page = <CitizenDashboard />;
  }

  return (
    <AppCtx.Provider value={state}>
      <div className="layout">
        <aside className="sidebar">
          <div className="brand">
            <span className="logo">⚖</span> AI Judge
          </div>
          <nav>
            {nav.map((n) => (
              <button
                key={n.route.name}
                className={`nav-item ${route.name === n.route.name ? "active" : ""}`}
                onClick={() => go(n.route)}
              >
                <span className="nav-icon">{n.icon}</span>
                {n.label}
              </button>
            ))}
          </nav>
          <div className="sidebar-foot">
            {DEMO_MODE && <span className="badge badge-muted">demo mode · mock API</span>}
          </div>
        </aside>
        <div className="main">
          <header className="topbar">
            <span className="role-pill">{roleLabel}</span>
            <div className="topbar-right">
              <select value={lang} onChange={(e) => changeLang(e.target.value as Lang)} aria-label="language">
                {Object.entries(LANG_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              <span className="user-name">{user.fullName}</span>
              <button className="btn ghost small" onClick={() => setUser(null)}>
                {t.signOut}
              </button>
            </div>
          </header>
          <main>{page}</main>
        </div>
        <div className="toasts">
          {toasts.map((x) => (
            <div key={x.id} className="toast">
              {x.msg}
            </div>
          ))}
        </div>
      </div>
    </AppCtx.Provider>
  );
}
