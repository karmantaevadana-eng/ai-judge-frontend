/**
 * Automated scenario tests of the demo API, retrieval and validation.
 * Run: npm test   (bundled with esbuild and executed by Node)
 */
import { api, validateFile } from "../src/services/api";
import { hybridSearch } from "../src/services/retrieval";

let passed = 0;
let failed = 0;
async function test(id: string, name: string, fn: () => Promise<void> | void) {
  try {
    await fn();
    passed++;
    console.log(`PASS ${id} ${name}`);
  } catch (e) {
    failed++;
    console.log(`FAIL ${id} ${name}: ${(e as Error).message}`);
  }
}
function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(msg);
}

(async () => {
  await test("TC-01", "valid login returns user with role", async () => {
    const u = await api.login("citizen@aijudge.kz", "demo");
    assert(u.role === "citizen", "role must be citizen");
  });
  await test("TC-02", "invalid password is rejected", async () => {
    let threw = false;
    try {
      await api.login("citizen@aijudge.kz", "wrong");
    } catch {
      threw = true;
    }
    assert(threw, "login must fail");
  });
  await test("TC-03", "file validation accepts allowed types and rejects others", () => {
    const f = (name: string, size: number) => ({ name, size }) as File;
    assert(validateFile(f("contract.pdf", 200_000)), "pdf allowed");
    assert(validateFile(f("scan.JPG", 1_000_000)), "jpg allowed");
    assert(!validateFile(f("virus.exe", 1000)), "exe rejected");
    assert(!validateFile(f("big.pdf", 11 * 1024 * 1024)), "11 MB rejected");
  });
  await test("TC-04", "labour question is classified and cited", async () => {
    const citizen = await api.login("citizen@aijudge.kz", "demo");
    const statuses: string[] = [];
    const r = await api.createRequest(
      citizen,
      { title: "", question: "My employer forces me to work overtime every weekend without written consent and does not pay extra.", language: "en", files: [] },
      (s) => statuses.push(s),
    );
    assert(r.area === "labor", `area ${r.area}`);
    assert(r.result && !r.result.insufficientContext, "must answer");
    assert(r.result!.citations[0].chunk.article === "Art. 77", `top ${r.result!.citations[0].chunk.article}`);
    assert(statuses.includes("retrieving") && statuses.includes("generating"), "pipeline statuses");
  });
  await test("TC-05", "out-of-scope question triggers abstention", async () => {
    const citizen = await api.login("citizen@aijudge.kz", "demo");
    const r = await api.createRequest(
      citizen,
      { title: "", question: "Can my neighbour's dog be considered dangerous under international maritime law?", language: "en", files: [] },
      () => {},
    );
    assert(r.result?.insufficientContext === true, "must abstain");
  });
  await test("TC-06", "Russian query retrieves wage article", () => {
    const o = hybridSearch("Мне не выплачивают зарплату уже два месяца, работодатель говорит подождать.");
    assert(!o.insufficient && o.citations[0].chunk.article === "Art. 113", `got ${o.citations[0]?.chunk.article}`);
  });
  await test("TC-07", "consumer question retrieves Art. 30", () => {
    const o = hybridSearch("I bought a phone and it is broken, the shop refuses a refund");
    assert(o.area === "consumer" && o.citations[0].chunk.article === "Art. 30", `got ${o.citations[0]?.chunk.article}`);
  });
  await test("TC-08", "citizen cannot open another user's request (RBAC)", async () => {
    const citizen = await api.login("citizen@aijudge.kz", "demo");
    let threw = false;
    try {
      await api.getRequest(citizen, "REQ-1042");
    } catch {
      threw = true;
    }
    assert(threw, "access must be denied");
  });
  await test("TC-09", "specialist sees only assigned cases and can approve", async () => {
    const lawyer = await api.login("lawyer@aijudge.kz", "demo");
    const list = await api.listRequests(lawyer);
    assert(list.every((r) => r.assignedTo === lawyer.id), "only assigned");
    const r = await api.saveReview(lawyer, "REQ-1042", { verified: ["lc-113"], notes: "ok", state: "approved" });
    assert(r.reviewState === "approved" && r.status === "ready", "approved");
    assert(r.result!.citations.some((c) => c.verified), "citation verified");
  });
  await test("TC-10", "citizen cannot save a specialist review", async () => {
    const citizen = await api.login("citizen@aijudge.kz", "demo");
    let threw = false;
    try {
      await api.saveReview(citizen, "REQ-1043", { state: "approved" });
    } catch {
      threw = true;
    }
    assert(threw, "must be denied");
  });
  await test("TC-11", "administrator changes role and event is audited; non-admin denied", async () => {
    const admin = await api.login("admin@aijudge.kz", "demo");
    const users = await api.setRole(admin, "u4", "specialist");
    assert(users.find((u) => u.id === "u4")!.role === "specialist", "role changed");
    const audit = await api.listAudit(admin);
    assert(audit.some((e) => e.action === "ROLE_CHANGE"), "audited");
    const citizen = await api.login("citizen@aijudge.kz", "demo");
    let threw = false;
    try {
      await api.listAudit(citizen);
    } catch {
      threw = true;
    }
    assert(threw, "citizen denied");
  });
  await test("TC-12", "follow-up question receives grounded answer", async () => {
    const citizen = await api.login("citizen@aijudge.kz", "demo");
    const r = await api.sendMessage(citizen, "REQ-1043", "What documents do I need?");
    assert(r.chat.length >= 2 && r.chat[r.chat.length - 1].author === "assistant", "assistant replied");
  });
  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed) process.exit(1);
})();
