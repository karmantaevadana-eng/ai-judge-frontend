import { useRef, useState, type ReactNode } from "react";
import type { Citation, RequestStatus } from "../types";
import { useApp } from "../context";
import { ALLOWED_EXT, validateFile } from "../services/api";
import { shortSource } from "../services/generator";

export function Disclaimer() {
  const { t } = useApp();
  return (
    <div className="disclaimer" role="note">
      <span className="disclaimer-icon" aria-hidden>
        ⚖
      </span>
      <div>
        <strong>{t.disclaimerTitle}</strong>
        <p>{t.disclaimer}</p>
      </div>
    </div>
  );
}

const STATUS_CLASS: Record<RequestStatus, string> = {
  received: "badge-muted",
  extracting: "badge-info",
  retrieving: "badge-info",
  generating: "badge-info",
  ready: "badge-ok",
  needs_review: "badge-warn",
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  const label = status === "needs_review" ? "Specialist review" : status[0].toUpperCase() + status.slice(1);
  return <span className={`badge ${STATUS_CLASS[status]}`}>{label}</span>;
}

const STEPS: RequestStatus[] = ["received", "extracting", "retrieving", "generating", "ready"];

export function Pipeline({ current, hasFiles }: { current: RequestStatus; hasFiles: boolean }) {
  const { t } = useApp();
  const labels: Record<string, string> = {
    received: t.stReceived,
    extracting: t.stExtracting,
    retrieving: t.stRetrieving,
    generating: t.stGenerating,
    ready: t.stReady,
  };
  const steps = STEPS.filter((s) => hasFiles || s !== "extracting");
  const idx = current === "needs_review" ? steps.length - 1 : steps.indexOf(current);
  return (
    <ol className="pipeline" aria-live="polite">
      {steps.map((s, i) => (
        <li key={s} className={i < idx ? "done" : i === idx ? (s === "ready" ? "done" : "active") : ""}>
          <span className="dot">{i < idx || (i === idx && s === "ready") ? "✓" : i + 1}</span>
          {labels[s]}
        </li>
      ))}
    </ol>
  );
}

export function CitationCard({
  c,
  index,
  onToggle,
}: {
  c: Citation;
  index: number;
  onToggle?: (id: string) => void;
}) {
  const { t } = useApp();
  const [open, setOpen] = useState(index === 0);
  return (
    <article className={`citation ${c.verified ? "verified" : ""}`}>
      <header onClick={() => setOpen(!open)}>
        <span className="cite-num">[{index + 1}]</span>
        <div className="cite-title">
          <strong>
            {c.chunk.article}. {c.chunk.heading}
          </strong>
          <small>{shortSource(c.chunk.sourceId)} · in force since {c.chunk.effectiveDate}</small>
        </div>
        <span className="score" title="Hybrid relevance (BM25 + vector, RRF)">
          {t.relevance}: {Math.round(c.score * 100)}%
        </span>
      </header>
      {open && (
        <div className="cite-body">
          <p>{c.chunk.text}</p>
          <div className="cite-meta">
            <span>lexical rank #{c.lexicalRank || "–"}</span>
            <span>semantic rank #{c.semanticRank || "–"}</span>
            <a href={c.chunk.url} target="_blank" rel="noreferrer">
              {t.openSource} ↗
            </a>
            {onToggle && (
              <label className="check">
                <input type="checkbox" checked={!!c.verified} onChange={() => onToggle(c.chunk.id)} /> {t.verify}
              </label>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

export function FileDrop({ files, setFiles }: { files: File[]; setFiles: (f: File[]) => void }) {
  const { t, toast } = useApp();
  const ref = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const add = (list: FileList | null) => {
    if (!list) return;
    const ok: File[] = [];
    Array.from(list).forEach((f) => (validateFile(f) ? ok.push(f) : toast(`${t.badFile}: ${f.name}`)));
    setFiles([...files, ...ok].slice(0, 5));
  };
  return (
    <div>
      <div
        className={`drop ${over ? "over" : ""}`}
        onClick={() => ref.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          add(e.dataTransfer.files);
        }}
        role="button"
        tabIndex={0}
      >
        <span className="drop-icon">⇪</span>
        {t.dropHere}
        <input ref={ref} type="file" hidden multiple accept={ALLOWED_EXT.join(",")} onChange={(e) => add(e.target.files)} />
      </div>
      {files.length > 0 && (
        <ul className="file-list">
          {files.map((f, i) => (
            <li key={i}>
              📄 {f.name} <small>({Math.round(f.size / 1024)} KB)</small>
              <button className="link" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label="remove">
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Card({ title, children, actions }: { title?: ReactNode; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="card">
      {(title || actions) && (
        <div className="card-head">
          {title && <h3>{title}</h3>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, tone }: { label: string; value: number | string; tone?: string }) {
  return (
    <div className={`stat ${tone ?? ""}`}>
      <span className="stat-value">{value}</span>
      <span className="stat-label">{label}</span>
    </div>
  );
}
