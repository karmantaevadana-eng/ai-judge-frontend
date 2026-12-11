import { useEffect, useState } from "react";
import type { Lang, LegalRequest, RequestStatus } from "../types";
import { fmtDate, useApp } from "../context";
import { api } from "../services/api";
import { AREA_LABEL } from "../data/corpus";
import { EXAMPLES } from "../data/seed";
import { LANG_LABEL } from "../i18n";
import { Card, Disclaimer, FileDrop, Pipeline, Stat, StatusBadge } from "../components/ui";

function useRequests() {
  const { user } = useApp();
  const [items, setItems] = useState<LegalRequest[] | null>(null);
  useEffect(() => {
    api.listRequests(user).then(setItems);
  }, [user]);
  return items;
}

export function RequestTable({ items }: { items: LegalRequest[] }) {
  const { t, go, user } = useApp();
  if (!items.length) return <p className="muted">{t.noRequests}</p>;
  return (
    <table className="table">
      <thead>
        <tr>
          <th>ID</th>
          <th>{t.title}</th>
          <th>Area</th>
          <th>{t.status}</th>
          <th>{t.created}</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {items.map((r) => (
          <tr key={r.id}>
            <td className="mono">{r.id}</td>
            <td>{r.title}</td>
            <td>{AREA_LABEL[r.area]}</td>
            <td>
              <StatusBadge status={r.status} />
            </td>
            <td>{fmtDate(r.createdAt)}</td>
            <td>
              <button className="btn small" onClick={() => go(user.role === "specialist" ? { name: "case", id: r.id } : { name: "request", id: r.id })}>
                {t.open}
              </button>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function CitizenDashboard() {
  const { t, user, go } = useApp();
  const items = useRequests();
  return (
    <div className="page">
      <div className="hero-card">
        <div>
          <h1>
            {t.hello}, {user.fullName.split(" ")[0]}
          </h1>
          <p>{t.dashIntro}</p>
        </div>
        <button className="btn primary lg" onClick={() => go({ name: "new" })}>
          + {t.startNew}
        </button>
      </div>
      <div className="stats">
        <Stat label={t.statTotal} value={items?.length ?? "–"} />
        <Stat label={t.statReady} value={items?.filter((r) => r.status === "ready").length ?? "–"} tone="ok" />
        <Stat label={t.statReview} value={items?.filter((r) => r.status === "needs_review").length ?? "–"} tone="warn" />
      </div>
      <Card title={t.recent}>{items ? <RequestTable items={items.slice(0, 5)} /> : <p className="muted">Loading…</p>}</Card>
      <Disclaimer />
    </div>
  );
}

export function History() {
  const { t } = useApp();
  const items = useRequests();
  return (
    <div className="page">
      <h1>{t.navHistory}</h1>
      <Card>{items ? <RequestTable items={items} /> : <p className="muted">Loading…</p>}</Card>
    </div>
  );
}

export function NewRequest() {
  const { t, user, lang, go, toast } = useApp();
  const [title, setTitle] = useState("");
  const [question, setQuestion] = useState("");
  const [answerLang, setAnswerLang] = useState<Lang>(lang);
  const [files, setFiles] = useState<File[]>([]);
  const [consent, setConsent] = useState(false);
  const [status, setStatus] = useState<RequestStatus | null>(null);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (question.trim().length < 20) return setError(t.required);
    if (!consent) return setError(t.consentRequired);
    setError("");
    try {
      const r = await api.createRequest(user, { title, question, language: answerLang, files }, setStatus);
      setTimeout(() => go({ name: "request", id: r.id }), 600);
    } catch (err) {
      setStatus(null);
      toast((err as Error).message);
    }
  };

  if (status)
    return (
      <div className="page narrow">
        <h1>{t.analyze}…</h1>
        <Card>
          <Pipeline current={status} hasFiles={files.length > 0} />
          <p className="muted small">Hybrid retrieval: BM25 + pgvector, fused with Reciprocal Rank Fusion. Generation is constrained to retrieved passages.</p>
        </Card>
      </div>
    );

  return (
    <form className="page narrow" onSubmit={submit}>
      <h1>{t.navNewRequest}</h1>
      <Card>
        <label>
          {t.title}
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} placeholder="e.g. Unpaid salary after dismissal" />
        </label>
        <label>
          {t.describe}
          <textarea rows={7} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={t.describeHint} maxLength={4000} />
          <small className="muted">
            {question.length}/4000 · {t.describeHint}
          </small>
        </label>
        <div className="examples">
          <small>{t.examples}:</small>
          {EXAMPLES.map((ex, i) => (
            <button type="button" key={i} className="chip" onClick={() => setQuestion(ex)} title={ex}>
              {ex.slice(0, 42)}…
            </button>
          ))}
        </div>
        <label>
          {t.language}
          <select value={answerLang} onChange={(e) => setAnswerLang(e.target.value as Lang)}>
            {Object.entries(LANG_LABEL).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <div className="field">
          <span>{t.attach}</span>
          <FileDrop files={files} setFiles={setFiles} />
        </div>
        <label className="check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> {t.consent}
        </label>
        <p className="muted small">🔒 {t.privacy}</p>
        {error && <div className="error">{error}</div>}
        <div className="row-end">
          <button type="button" className="btn ghost" onClick={() => go({ name: "dashboard" })}>
            {t.back}
          </button>
          <button className="btn primary">{t.analyze} →</button>
        </div>
      </Card>
    </form>
  );
}
