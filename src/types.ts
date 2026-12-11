// Domain types shared by the UI and the API layer.
// They mirror the backend Pydantic schemas (see thesis, Class Diagram).

export type Role = "citizen" | "specialist" | "admin";
export type Lang = "en" | "ru" | "kk";

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: Role;
}

export type RequestStatus =
  | "received"
  | "extracting"
  | "retrieving"
  | "generating"
  | "ready"
  | "needs_review";

export type ExtractionMethod = "native" | "ocr";

export interface UploadedDocument {
  id: string;
  fileName: string;
  fileType: string;
  sizeKb: number;
  method: ExtractionMethod;
  ocrConfidence: number; // 0..1
  extractedText: string;
  pages: number;
}

export type LegalArea = "labor" | "civil" | "consumer" | "personal_data";

export interface LegalChunk {
  id: string;
  sourceId: string;
  sourceTitle: string;
  area: LegalArea;
  article: string;
  heading: string;
  text: string;
  url: string;
  effectiveDate: string;
  keywords: string[];
}

export interface Citation {
  chunk: LegalChunk;
  score: number; // fused relevance 0..1
  lexicalRank: number;
  semanticRank: number;
  verified?: boolean; // set by a specialist
}

export interface AnalysisResult {
  id: string;
  summary: string;
  steps: string[];
  citations: Citation[];
  insufficientContext: boolean;
  confidence: number;
  modelVersion: string;
  generatedAt: string;
}

export interface ChatMessage {
  id: string;
  author: "user" | "assistant";
  text: string;
  at: string;
}

export interface LegalRequest {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  question: string;
  language: Lang;
  area: LegalArea | "unknown";
  status: RequestStatus;
  createdAt: string;
  documents: UploadedDocument[];
  result?: AnalysisResult;
  chat: ChatMessage[];
  assignedTo?: string;
  specialistNotes?: string;
  reviewState?: "pending" | "in_review" | "approved" | "returned";
}

export interface AuditEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  target: string;
  outcome: "success" | "denied" | "warning";
}
