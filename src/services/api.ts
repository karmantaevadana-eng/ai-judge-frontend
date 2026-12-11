import type {
  AuditEvent,
  ChatMessage,
  Lang,
  LegalArea,
  LegalRequest,
  RequestStatus,
  UploadedDocument,
  User,
  Role,
} from "../types";
import { DEMO_USERS, SEED_AUDIT, SEED_REQUESTS } from "../data/seed";
import { hybridSearch, type RetrievalOutcome } from "./retrieval";
import { composeAnswer, followUpAnswer } from "./generator";

/** Contract shared by the mock implementation and the HTTP (FastAPI) client. */
export interface ApiClient {
  login(email: string, password: string): Promise<User>;
  listRequests(user: User): Promise<LegalRequest[]>;
  getRequest(user: User, id: string): Promise<LegalRequest>;
  createRequest(
    user: User,
    input: { title: string; question: string; language: Lang; files: File[] },
    onStatus: (s: RequestStatus) => void,
  ): Promise<LegalRequest>;
  sendMessage(user: User, id: string, text: string): Promise<LegalRequest>;
  requestReview(user: User, id: string): Promise<LegalRequest>;
  saveReview(
    user: User,
    id: string,
    patch: { notes?: string; verified?: string[]; state?: LegalRequest["reviewState"] },
  ): Promise<LegalRequest>;
  searchLaw(query: string, area?: LegalArea): Promise<RetrievalOutcome>;
  listUsers(user: User): Promise<User[]>;
  setRole(user: User, targetId: string, role: Role): Promise<User[]>;
  listAudit(user: User): Promise<AuditEvent[]>;
}

export const ALLOWED_TYPES = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain", "image/jpeg", "image/png"];
export const ALLOWED_EXT = [".pdf", ".docx", ".txt", ".jpg", ".jpeg", ".png"];
export const MAX_FILE_MB = 10;

export function validateFile(f: File): boolean {
  const ext = f.name.slice(f.name.lastIndexOf(".")).toLowerCase();
  return ALLOWED_EXT.includes(ext) && f.size <= MAX_FILE_MB * 1024 * 1024;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date().toISOString();

class ForbiddenError extends Error {
  constructor() {
    super("403 Forbidden: insufficient role or not assigned");
  }
}

/* ------------------------------------------------------------------ */
/* Mock implementation (demo mode, no backend required)                */
/* ------------------------------------------------------------------ */

class MockApi implements ApiClient {
  private users = DEMO_USERS.map(({ password: _p, ...u }) => u);
  private requests: LegalRequest[] = structuredClone(SEED_REQUESTS);
  private audit: AuditEvent[] = [...SEED_AUDIT];
  private seq = 1044;

  private log(actor: string, action: string, target: string, outcome: AuditEvent["outcome"] = "success") {
    this.audit.unshift({ id: `a${Date.now()}${Math.random()}`, at: now(), actor, action, target, outcome });
  }

  private canSee(user: User, r: LegalRequest) {
    if (user.role === "citizen") return r.ownerId === user.id;
    if (user.role === "specialist") return r.assignedTo === user.id;
    return false; // administrators do not read case content
  }

  async login(email: string, password: string) {
    await wait(300);
    const u = DEMO_USERS.find((x) => x.email === email.trim().toLowerCase() && x.password === password);
    if (!u) {
      this.log(email, "LOGIN", "session", "denied");
      throw new Error("Invalid email or password");
    }
    this.log(u.email, "LOGIN", "session");
    const { password: _p, ...user } = u;
    return user;
  }

  async listRequests(user: User) {
    await wait(150);
    return this.requests.filter((r) => this.canSee(user, r)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getRequest(user: User, id: string) {
    const r = this.requests.find((x) => x.id === id);
    if (!r || !this.canSee(user, r)) {
      this.log(user.email, "OPEN_CASE", id, "denied");
      throw new ForbiddenError();
    }
    return structuredClone(r);
  }

  async createRequest(
    user: User,
    input: { title: string; question: string; language: Lang; files: File[] },
    onStatus: (s: RequestStatus) => void,
  ) {
    onStatus("received");
    await wait(500);
    const docs: UploadedDocument[] = [];
    if (input.files.length) {
      onStatus("extracting");
      for (const f of input.files) docs.push(await this.extract(f));
    }
    onStatus("retrieving");
    await wait(700);
    const extra = docs.map((d) => d.extractedText).join(" ");
    const outcome = hybridSearch(`${input.title} ${input.question} ${extra}`);
    onStatus("generating");
    await wait(800);
    const result = composeAnswer(outcome, input.language);
    const lowOcr = docs.some((d) => d.method === "ocr" && d.ocrConfidence < 0.75);
    const req: LegalRequest = {
      id: `REQ-${this.seq++}`,
      ownerId: user.id,
      ownerName: user.fullName,
      title: input.title || input.question.slice(0, 48) + "…",
      question: input.question,
      language: input.language,
      area: outcome.area,
      status: lowOcr ? "needs_review" : "ready",
      createdAt: now(),
      documents: docs,
      result,
      chat: [],
      assignedTo: lowOcr ? "u2" : undefined,
      reviewState: lowOcr ? "pending" : undefined,
    };
    this.requests.unshift(req);
    this.log(user.email, "REQUEST_CREATE", req.id);
    if (result.insufficientContext) this.log("system", "ABSTAIN_INSUFFICIENT_CONTEXT", req.id, "warning");
    onStatus(req.status);
    return structuredClone(req);
  }

  private async extract(f: File): Promise<UploadedDocument> {
    await wait(600);
    const isImage = f.type.startsWith("image/");
    let text = "";
    if (f.type === "text/plain" || f.name.endsWith(".txt")) {
      text = (await f.text()).slice(0, 4000);
    } else {
      text = `[${isImage ? "OCR (Tesseract eng+rus+kaz)" : "native text layer"}] Content of “${f.name}” will be extracted by the backend document service. In demo mode only metadata is shown.`;
    }
    return {
      id: `d${Date.now()}`,
      fileName: f.name,
      fileType: f.type || "application/octet-stream",
      sizeKb: Math.round(f.size / 1024),
      method: isImage ? "ocr" : "native",
      ocrConfidence: isImage ? 0.68 + Math.random() * 0.25 : 1,
      pages: 1,
      extractedText: text,
    };
  }

  async sendMessage(user: User, id: string, text: string) {
    const r = this.requests.find((x) => x.id === id);
    if (!r || !this.canSee(user, r)) throw new ForbiddenError();
    const m: ChatMessage = { id: `m${Date.now()}`, author: "user", text, at: now() };
    r.chat.push(m);
    await wait(700);
    r.chat.push({ id: `m${Date.now()}a`, author: "assistant", text: followUpAnswer(text, r.result, r.language), at: now() });
    return structuredClone(r);
  }

  async requestReview(user: User, id: string) {
    const r = this.requests.find((x) => x.id === id);
    if (!r || r.ownerId !== user.id) throw new ForbiddenError();
    r.assignedTo = "u2";
    r.reviewState = "pending";
    r.status = "needs_review";
    this.log(user.email, "REVIEW_REQUEST", id);
    return structuredClone(r);
  }

  async saveReview(
    user: User,
    id: string,
    patch: { notes?: string; verified?: string[]; state?: LegalRequest["reviewState"] },
  ) {
    const r = this.requests.find((x) => x.id === id);
    if (user.role !== "specialist" || !r || r.assignedTo !== user.id) {
      this.log(user.email, "REVIEW_SAVE", id, "denied");
      throw new ForbiddenError();
    }
    if (patch.notes !== undefined) r.specialistNotes = patch.notes;
    if (patch.verified && r.result)
      r.result.citations = r.result.citations.map((c) => ({ ...c, verified: patch.verified!.includes(c.chunk.id) }));
    if (patch.state) {
      r.reviewState = patch.state;
      if (patch.state === "approved") r.status = "ready";
      this.log(user.email, patch.state === "approved" ? "REVIEW_APPROVE" : "REVIEW_RETURN", id);
    } else {
      r.reviewState = "in_review";
      this.log(user.email, "REVIEW_SAVE", id);
    }
    return structuredClone(r);
  }

  async searchLaw(query: string, area?: LegalArea) {
    await wait(200);
    return hybridSearch(query, 8, area);
  }

  async listUsers(user: User) {
    if (user.role !== "admin") throw new ForbiddenError();
    return [...this.users];
  }

  async setRole(user: User, targetId: string, role: Role) {
    if (user.role !== "admin") throw new ForbiddenError();
    this.users = this.users.map((u) => (u.id === targetId ? { ...u, role } : u));
    this.log(user.email, "ROLE_CHANGE", `${targetId} → ${role}`);
    return [...this.users];
  }

  async listAudit(user: User) {
    if (user.role !== "admin") throw new ForbiddenError();
    return [...this.audit];
  }
}

/* ------------------------------------------------------------------ */
/* HTTP implementation for the FastAPI backend                         */
/* ------------------------------------------------------------------ */

class HttpApi implements ApiClient {
  private token = "";
  constructor(private base: string) {}

  private async call<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(`${this.base}${path}`, {
      ...init,
      headers: {
        ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
        ...init.headers,
      },
    });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    return res.json() as Promise<T>;
  }

  async login(email: string, password: string) {
    const r = await this.call<{ access_token: string; user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    this.token = r.access_token;
    return r.user;
  }
  listRequests() {
    return this.call<LegalRequest[]>("/requests");
  }
  getRequest(_u: User, id: string) {
    return this.call<LegalRequest>(`/requests/${id}`);
  }
  async createRequest(
    _u: User,
    input: { title: string; question: string; language: Lang; files: File[] },
    onStatus: (s: RequestStatus) => void,
  ) {
    const fd = new FormData();
    fd.append("title", input.title);
    fd.append("question", input.question);
    fd.append("language", input.language);
    input.files.forEach((f) => fd.append("files", f));
    onStatus("received");
    const { id } = await this.call<{ id: string }>("/requests", { method: "POST", body: fd });
    // poll processing status
    for (;;) {
      const r = await this.call<LegalRequest>(`/requests/${id}`);
      onStatus(r.status);
      if (r.status === "ready" || r.status === "needs_review") return r;
      await wait(1000);
    }
  }
  sendMessage(_u: User, id: string, text: string) {
    return this.call<LegalRequest>(`/requests/${id}/messages`, { method: "POST", body: JSON.stringify({ text }) });
  }
  requestReview(_u: User, id: string) {
    return this.call<LegalRequest>(`/requests/${id}/review-request`, { method: "POST" });
  }
  saveReview(_u: User, id: string, patch: object) {
    return this.call<LegalRequest>(`/cases/${id}/review`, { method: "PATCH", body: JSON.stringify(patch) });
  }
  searchLaw(query: string, area?: LegalArea) {
    const p = new URLSearchParams({ q: query, ...(area ? { area } : {}) });
    return this.call<RetrievalOutcome>(`/legal/search?${p}`);
  }
  listUsers() {
    return this.call<User[]>("/admin/users");
  }
  setRole(_u: User, targetId: string, role: Role) {
    return this.call<User[]>(`/admin/users/${targetId}/role`, { method: "PUT", body: JSON.stringify({ role }) });
  }
  listAudit() {
    return this.call<AuditEvent[]>("/admin/audit");
  }
}

const API_URL = import.meta.env.VITE_API_URL as string | undefined;
export const api: ApiClient = API_URL ? new HttpApi(API_URL) : new MockApi();
export const DEMO_MODE = !API_URL;
