import { useState } from "react";
import type { Lang, User } from "../types";
import { api, DEMO_MODE } from "../services/api";
import { DEMO_USERS } from "../data/seed";
import { DICTS, LANG_LABEL } from "../i18n";

export default function Login({ lang, setLang, onLogin }: { lang: Lang; setLang: (l: Lang) => void; onLogin: (u: User) => void }) {
  const t = DICTS[lang];
  const [email, setEmail] = useState("citizen@aijudge.kz");
  const [password, setPassword] = useState("demo");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e?: React.FormEvent, em = email, pw = password) => {
    e?.preventDefault();
    setBusy(true);
    setError("");
    try {
      onLogin(await api.login(em, pw));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-wrap">
      <div className="login-hero">
        <div className="brand big">
          <span className="logo">⚖</span> AI Judge
        </div>
        <h1>{t.tagline}</h1>
        <ul className="hero-points">
          <li>Plain-language questions in English, Russian and Kazakh</li>
          <li>Answers grounded in verified legislation of the Republic of Kazakhstan</li>
          <li>Every statement linked to an article — no invented citations</li>
          <li>Human-in-the-loop review by legal specialists</li>
        </ul>
      </div>
      <form className="login-card" onSubmit={submit}>
        <div className="row-between">
          <h2>{t.signIn}</h2>
          <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} aria-label="language">
            {Object.entries(LANG_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <label>
          {t.email}
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
        </label>
        <label>
          {t.password}
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
        </label>
        {error && <div className="error">{error}</div>}
        <button className="btn primary full" disabled={busy}>
          {busy ? "…" : t.signIn}
        </button>
        {DEMO_MODE && (
          <div className="demo-box">
            <small>{t.demoAccounts} — {t.chooseRole}:</small>
            <div className="demo-buttons">
              {DEMO_USERS.slice(0, 3).map((u) => (
                <button
                  type="button"
                  key={u.id}
                  className="btn ghost"
                  onClick={() => {
                    setEmail(u.email);
                    setPassword(u.password);
                    submit(undefined, u.email, u.password);
                  }}
                >
                  {u.role === "citizen" ? t.citizen : u.role === "specialist" ? t.specialist : t.admin}
                </button>
              ))}
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
