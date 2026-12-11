import { useEffect, useRef, useState } from "react";
import type { LegalRequest } from "../types";
import { fmtDate, useApp } from "../context";
import { api } from "../services/api";
import { ABSTAIN_THRESHOLD } from "../services/retrieval";
import { AREA_LABEL } from "../data/corpus";
import { Card, CitationCard, Disclaimer, StatusBadge } from "../components/ui";

export function DocumentPanel({ r, sideBySide }: { r: LegalRequest; sideBySide?: boolean }) {
  const { t } = useApp();
  if (!r.documents.length) return null;
  return (
    <Card title={t.documents}>
      {r.documents.map((d) => (
        <div key={d.id} className={sideBySide ? "doc split" : "doc"}>
          {sideBySide && (
            <div className="doc-original">
              <small className="muted">{t.original}</small>
              <div className="scan" aria-label="document preview">
                <span>📄</span>
                <strong>{d.fileName}</strong>
                <small>
                  {d.fileType} · {d.sizeKb} KB · {d.pages} p.
                </small>
              </div>
            </div>
          )}
          <div className="doc-text">
            <div className="row-between">
              <small className="muted">
                {t.extracted} · {d.method === "ocr" ? "OCR (Tesseract)" : "native"} {!sideBySide && `· ${d.fileName}`}
              </small>
              {d.method === "ocr" && (
                <span className={`badge ${d.ocrConfidence < 0.75 ? "badge-warn" : "badge-ok"}`}>OCR {Math.round(d.ocrConfidence * 100)}%</span>
              )}
            </div>
            {d.method === "ocr" && d.ocrConfidence < 0.75 && <div className="warn-line">⚠ {t.ocrLow}</div>}
            <pre>{d.extractedText}</pre>
          </div>
        </div>
      ))}
    </Card>
  );
}

export function AnswerPanel({ r, onToggle }: { r: LegalRequest; onToggle?: (id: string) => void }) {
  const { t } = useApp();
  const res = r.result;
  if (!res) return null;
  if (res.insufficientContext)
    return (
      <Card>
        <div className="abstain">
          <h3>⚠ {t.insufficient}</h3>
          <p>{t.insufficientText}</p>
          <small className="muted">Top retrieval score {Math.round(res.confidence * 100)}% is below the abstention threshold ({Math.round(ABSTAIN_THRESHOLD * 100)}%).</small>
        </div>
      </Card>
    );
  return (
    <>
      <Card
        title={t.summary}
        actions={<span className="badge badge-info">confidence {Math.round(res.confidence * 100)}%</span>}
      >
        <p className="answer">{res.summary}</p>
        <h4>{t.nextSteps}</h4>
        <ol className="steps">
          {res.steps.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ol>
        <small className="muted">
          {res.modelVersion} · {fmtDate(res.generatedAt)}
        </small>
      </Card>
      <Card title={`${t.sources} (${res.citations.length})`}>
        {res.citations.map((c, i) => (
          <CitationCard key={c.chunk.id} c={c} index={i} onToggle={onToggle} />
        ))}
      </Card>
    </>
  );
}

export default function RequestView({ id }: { id: string }) {
  const { t, user, go, toast } = useApp();
  const [r, setR] = useState<LegalRequest | null>(null);
  const [msg, setMsg] = useState("");
  const [sending, setSending] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api
      .getRequest(user, id)
      .then(setR)
      .catch((e) => {
        toast(e.message);
        go({ name: "history" });
      });
  }, [id, user, go, toast]);

  useEffect(() => end.current?.scrollIntoView({ behavior: "smooth" }), [r?.chat.length]);

  if (!r) return <div className="page">Loading…</div>;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!msg.trim()) return;
    setSending(true);
    const text = msg;
    setMsg("");
    setR(await api.sendMessage(user, r.id, text));
    setSending(false);
  };

  return (
    <div className="page">
      <button className="link" onClick={() => go({ name: "history" })}>
        ← {t.back}
      </button>
      <div className="row-between">
        <h1>{r.title}</h1>
        <StatusBadge status={r.status} />
      </div>
      <p className="muted">
        {r.id} · {AREA_LABEL[r.area]} · {fmtDate(r.createdAt)}
      </p>
      <Card>
        <blockquote className="question">{r.question}</blockquote>
      </Card>
      <Disclaimer />
      <div className="grid-2">
        <div>
          <AnswerPanel r={r} />
        </div>
        <div>
          {r.reviewState && (
            <Card title="Specialist review">
              <p>
                <span className={`badge ${r.reviewState === "approved" ? "badge-ok" : "badge-warn"}`}>{r.reviewState}</span>
              </p>
              {r.specialistNotes && <p className="note">“{r.specialistNotes}”</p>}
            </Card>
          )}
          <DocumentPanel r={r} />
          <Card title="Follow-up">
            <div className="chat">
              {r.chat.length === 0 && <p className="muted small">{t.askFollowUp}</p>}
              {r.chat.map((m) => (
                <div key={m.id} className={`bubble ${m.author}`}>
                  {m.text}
                </div>
              ))}
              {sending && <div className="bubble assistant typing">…</div>}
              <div ref={end} />
            </div>
            <form className="chat-input" onSubmit={send}>
              <input value={msg} onChange={(e) => setMsg(e.target.value)} placeholder={t.askFollowUp} />
              <button className="btn primary" disabled={sending}>
                {t.send}
              </button>
            </form>
          </Card>
          {!r.reviewState && !r.result?.insufficientContext && (
            <button
              className="btn full"
              onClick={async () => {
                setR(await api.requestReview(user, r.id));
                toast(t.reviewRequested);
              }}
            >
              👩‍⚖️ {t.requestReview}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
