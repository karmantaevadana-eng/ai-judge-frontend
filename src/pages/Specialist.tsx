import { useEffect, useState } from "react";
import type { LegalArea, LegalRequest } from "../types";
import { fmtDate, useApp } from "../context";
import { api } from "../services/api";
import type { RetrievalOutcome } from "../services/retrieval";
import { AREA_LABEL } from "../data/corpus";
import { Card, CitationCard, Stat, StatusBadge } from "../components/ui";
import { RequestTable } from "./Citizen";
import { AnswerPanel, DocumentPanel } from "./RequestView";

export function CaseQueue() {
  const { t, user } = useApp();
  const [items, setItems] = useState<LegalRequest[] | null>(null);
  useEffect(() => {
    api.listRequests(user).then(setItems);
  }, [user]);
  return (
    <div className="page">
      <h1>{t.caseQueue}</h1>
      <div className="stats">
        <Stat label="Assigned" value={items?.length ?? "–"} />
        <Stat label="Pending" value={items?.filter((r) => r.reviewState === "pending").length ?? "–"} tone="warn" />
        <Stat label="Approved" value={items?.filter((r) => r.reviewState === "approved").length ?? "–"} tone="ok" />
      </div>
      <Card>{items ? <RequestTable items={items} /> : <p className="muted">Loading…</p>}</Card>
    </div>
  );
}

export function CaseReview({ id }: { id: string }) {
  const { t, user, go, toast } = useApp();
  const [r, setR] = useState<LegalRequest | null>(null);
  const [notes, setNotes] = useState("");

  useEffect(() => {
    api
      .getRequest(user, id)
      .then((x) => {
        setR(x);
        setNotes(x.specialistNotes ?? "");
      })
      .catch((e) => {
        toast(e.message);
        go({ name: "cases" });
      });
  }, [id, user, go, toast]);

  if (!r) return <div className="page">Loading…</div>;

  const verified = r.result?.citations.filter((c) => c.verified).map((c) => c.chunk.id) ?? [];
  const toggle = async (cid: string) => {
    const next = verified.includes(cid) ? verified.filter((x) => x !== cid) : [...verified, cid];
    setR(await api.saveReview(user, r.id, { verified: next }));
  };

  return (
    <div className="page">
      <button className="link" onClick={() => go({ name: "cases" })}>
        ← {t.back}
      </button>
      <div className="row-between">
        <h1>
          {r.id}: {r.title}
        </h1>
        <StatusBadge status={r.status} />
      </div>
      <p className="muted">
        {r.ownerName} · {AREA_LABEL[r.area]} · {fmtDate(r.createdAt)} · review: <b>{r.reviewState}</b>
      </p>
      <Card title="Citizen's description">
        <blockquote className="question">{r.question}</blockquote>
      </Card>
      <DocumentPanel r={r} sideBySide />
      <div className="grid-2">
        <div>
          <AnswerPanel r={r} onToggle={toggle} />
        </div>
        <div>
          <Card title={t.notes}>
            <textarea rows={8} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Legal assessment, missing facts, applicable articles…" />
            <div className="row-end">
              <button
                className="btn"
                onClick={async () => {
                  setR(await api.saveReview(user, r.id, { notes }));
                  toast(t.saved);
                }}
              >
                {t.saveNotes}
              </button>
            </div>
          </Card>
          <Card title="Decision">
            <p className="muted small">
              Verified citations: {verified.length}/{r.result?.citations.length ?? 0}. The specialist confirms or returns the AI explanation; the system never issues a decision by itself.
            </p>
            <div className="row-end">
              <button
                className="btn warn"
                onClick={async () => {
                  setR(await api.saveReview(user, r.id, { notes, state: "returned" }));
                  toast("Returned to citizen");
                }}
              >
                {t.returnToCitizen}
              </button>
              <button
                className="btn primary"
                disabled={!r.result?.insufficientContext && verified.length === 0}
                title={verified.length === 0 ? "Verify at least one citation first" : ""}
                onClick={async () => {
                  setR(await api.saveReview(user, r.id, { notes, state: "approved" }));
                  toast("Approved");
                }}
              >
                ✓ {t.approve}
              </button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function LegalLibrary() {
  const { t } = useApp();
  const [q, setQ] = useState(() => new URLSearchParams(window.location.search).get("q") ?? "");
  const [area, setArea] = useState<LegalArea | "">("");
  const [out, setOut] = useState<RetrievalOutcome | null>(null);

  useEffect(() => {
    const h = setTimeout(() => {
      if (q.trim().length >= 3) api.searchLaw(q, area || undefined).then(setOut);
      else setOut(null);
    }, 250);
    return () => clearTimeout(h);
  }, [q, area]);

  return (
    <div className="page">
      <h1>{t.navLibrary}</h1>
      <div className="search-bar">
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchLaw} />
        <select value={area} onChange={(e) => setArea(e.target.value as LegalArea | "")}>
          <option value="">{t.allAreas}</option>
          {(["labor", "civil", "consumer", "personal_data"] as LegalArea[]).map((a) => (
            <option key={a} value={a}>
              {AREA_LABEL[a]}
            </option>
          ))}
        </select>
      </div>
      <p className="muted small">
        Try: “salary not paid”, “вернуть телефон”, “жалға алу пәтер”, “overtime”. Demo corpus — paraphrased excerpts; verify on adilet.zan.kz.
      </p>
      {out && (
        <Card title={`${out.citations.length} ${t.results}`}>
          {out.citations.length === 0 && <p className="muted">{t.insufficientText}</p>}
          {out.citations.map((c, i) => (
            <CitationCard key={c.chunk.id} c={c} index={i} />
          ))}
        </Card>
      )}
    </div>
  );
}
