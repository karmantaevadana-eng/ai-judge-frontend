# AI Judge — Frontend (React + TypeScript)

Frontend of the diploma project **"Development of an intellectual system of legal support for citizens and specialists based on artificial intelligence technologies"** (IITU, group IT1-2310).

Frontend author: Karmantaeva Dana.

## Features

| Role | Screens |
|---|---|
| Citizen | Dashboard, new request (plain-language description, EN/RU/KK answer language, file upload with validation, consent), processing pipeline, explanation with citations, follow-up chat, request history, request for specialist review |
| Legal specialist | Case queue, case review with the original document and the extracted (OCR) text side by side, citation verification, notes, approve or return |
| Administrator | Users and roles (RBAC), audit log |
| All | Legal library: hybrid search (BM25 + semantic) over the legislation corpus |

Safety mechanisms visible in the UI:

- a disclaimer on every result;
- an "Insufficient legal context" warning when retrieval relevance is below the threshold;
- a low-OCR-confidence flag;
- verify-before-approve for specialists.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve dist/ on http://localhost:4173
```

Without `VITE_API_URL`, the app runs in **demo mode**: an in-browser mock API simulates the backend, including hybrid retrieval with Reciprocal Rank Fusion, abstention and RBAC. To connect the FastAPI backend, create `.env`:

```
VITE_API_URL=http://localhost:8000/api
```

### Demo accounts (password `demo`)

- `citizen@aijudge.kz`
- `lawyer@aijudge.kz`
- `admin@aijudge.kz`

Deep links for demonstrations, which work in demo mode only:

- `?as=citizen&page=request&id=REQ-1043`
- `?as=specialist&page=case&id=REQ-1042`
- `?as=admin&page=audit`
- `&lang=ru` or `&lang=kk` sets the interface language.

## Structure

```
src/
  types.ts              domain model (mirrors backend schemas / class diagram)
  i18n.ts               EN / RU / KK dictionaries
  context.tsx           app state, router types
  data/corpus.ts        demo legal corpus (paraphrased, verify on adilet.zan.kz)
  data/seed.ts          demo users, requests, audit events
  services/api.ts       ApiClient interface, MockApi, HttpApi (FastAPI)
  services/retrieval.ts hybrid BM25 + semantic retrieval, RRF, abstention
  services/generator.ts citation-grounded answer composer (demo)
  components/ui.tsx     Disclaimer, Pipeline, CitationCard, FileDrop, ...
  pages/                Login, Citizen, RequestView, Specialist, Admin
```

## Expected backend REST contract

| Method | Path | Purpose |
|---|---|---|
| POST | /auth/login | JWT login → `{access_token, user}` |
| GET | /requests | list own/assigned requests |
| POST | /requests | multipart: title, question, language, files[] |
| GET | /requests/{id} | request with status, documents, result |
| POST | /requests/{id}/messages | follow-up question |
| POST | /requests/{id}/review-request | send to specialist |
| PATCH | /cases/{id}/review | notes, verified citations, decision |
| GET | /legal/search?q=&area= | hybrid search |
| GET | /admin/users, PUT /admin/users/{id}/role | RBAC |
| GET | /admin/audit | audit log |
