import type { AuditEvent, LegalRequest, User } from "../types";
import { hybridSearch } from "../services/retrieval";
import { composeAnswer } from "../services/generator";

export const DEMO_USERS: (User & { password: string })[] = [
  { id: "u1", fullName: "Aigerim Sadykova", email: "citizen@aijudge.kz", role: "citizen", password: "demo" },
  { id: "u2", fullName: "Nurlan Abenov (Advocate)", email: "lawyer@aijudge.kz", role: "specialist", password: "demo" },
  { id: "u3", fullName: "System Administrator", email: "admin@aijudge.kz", role: "admin", password: "demo" },
  { id: "u4", fullName: "Daniyar Omarov", email: "daniyar@mail.kz", role: "citizen", password: "demo" },
];

const q1 =
  "I was fired from my job last week without any explanation and they still have not paid my salary for October and compensation for unused vacation.";
const q2 =
  "I bought a phone two weeks ago and it is broken, the screen does not work. The shop refuses to give a refund and says only repair is possible.";

const q3 = "Can my neighbour's dog be considered dangerous under international maritime law?";

const r1 = composeAnswer(hybridSearch(q1), "en");
const r2 = composeAnswer(hybridSearch(q2), "en");
const r3 = composeAnswer(hybridSearch(q3), "en");

export const SEED_REQUESTS: LegalRequest[] = [
  {
    id: "REQ-1041",
    ownerId: "u1",
    ownerName: "Aigerim Sadykova",
    title: "Neighbour's dog and maritime law",
    question: q3,
    language: "en",
    area: "unknown",
    status: "ready",
    createdAt: "2026-12-07T08:30:00Z",
    documents: [],
    result: r3,
    chat: [],
  },
  {
    id: "REQ-1042",
    ownerId: "u4",
    ownerName: "Daniyar Omarov",
    title: "Dismissal without explanation, unpaid salary",
    question: q1,
    language: "en",
    area: "labor",
    status: "needs_review",
    createdAt: "2026-12-08T10:14:00Z",
    documents: [
      {
        id: "d1",
        fileName: "employment_contract_scan.jpg",
        fileType: "image/jpeg",
        sizeKb: 842,
        method: "ocr",
        ocrConfidence: 0.71,
        pages: 1,
        extractedText:
          "EMPLOYMENT CONTRACT No. 17/2025\nAlmaty, 01.03.2025\nEmployer: LLP \"S*** Trade\"\nEmployee: D. O*****\nPosition: sales manager\nSalary: 350 000 KZT per month, paid not later than the 10th day of the following month.\nAnnual paid leave: 24 calendar days.\n[low-confidence region: signature block]",
      },
    ],
    result: r1,
    chat: [],
    assignedTo: "u2",
    reviewState: "pending",
  },
  {
    id: "REQ-1043",
    ownerId: "u1",
    ownerName: "Aigerim Sadykova",
    title: "Defective phone, shop refuses refund",
    question: q2,
    language: "en",
    area: "consumer",
    status: "ready",
    createdAt: "2026-12-09T15:40:00Z",
    documents: [
      {
        id: "d2",
        fileName: "receipt.pdf",
        fileType: "application/pdf",
        sizeKb: 96,
        method: "native",
        ocrConfidence: 1,
        pages: 1,
        extractedText: "Fiscal receipt No. 000123\nSmartphone X12 128GB — 189 990 KZT\nDate: 25.11.2026\nWarranty: 12 months",
      },
    ],
    result: r2,
    chat: [],
    assignedTo: "u2",
    reviewState: "approved",
    specialistNotes: "Art. 30 applies; the consumer chooses the remedy, not the seller. Recommended to submit a written claim.",
  },
];

export const SEED_AUDIT: AuditEvent[] = [
  { id: "a1", at: "2026-12-08T10:14:03Z", actor: "daniyar@mail.kz", action: "REQUEST_CREATE", target: "REQ-1042", outcome: "success" },
  { id: "a2", at: "2026-12-08T10:14:09Z", actor: "system", action: "OCR_LOW_CONFIDENCE", target: "employment_contract_scan.jpg", outcome: "warning" },
  { id: "a3", at: "2026-12-09T09:01:44Z", actor: "lawyer@aijudge.kz", action: "LOGIN", target: "session", outcome: "success" },
  { id: "a4", at: "2026-12-09T09:05:12Z", actor: "citizen@aijudge.kz", action: "OPEN_CASE", target: "REQ-1042", outcome: "denied" },
  { id: "a5", at: "2026-12-09T15:40:20Z", actor: "citizen@aijudge.kz", action: "REQUEST_CREATE", target: "REQ-1043", outcome: "success" },
  { id: "a6", at: "2026-12-10T11:22:31Z", actor: "lawyer@aijudge.kz", action: "REVIEW_APPROVE", target: "REQ-1043", outcome: "success" },
];

export const EXAMPLES = [
  "My employer forces me to work overtime every weekend without written consent and does not pay extra.",
  "The landlord refuses to return my deposit after I moved out of the apartment, although the contract says it must be returned.",
  "Мне не выплачивают зарплату уже два месяца, работодатель говорит подождать. Что делать?",
  "Can my neighbour's dog be considered dangerous under international maritime law?",
];
