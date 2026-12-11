import type { LegalChunk } from "../types";

/**
 * Demo legal corpus (article-level chunks).
 *
 * IMPORTANT: texts below are short PARAPHRASED excerpts prepared for the
 * prototype only. In the production system the corpus is loaded from the
 * official Adilet legal information system (adilet.zan.kz), versioned and
 * re-indexed by the backend. Article numbers must be verified against the
 * current official text before any real use.
 */

const LABOR = "Labour Code of the Republic of Kazakhstan (No. 414-V, 23.11.2015)";
const CIVIL = "Civil Code of the Republic of Kazakhstan";
const CONSUMER = "Law of the RK \"On Protection of Consumer Rights\" (No. 274-IV, 04.05.2010)";
const PDATA = "Law of the RK \"On Personal Data and Their Protection\" (No. 94-V, 21.05.2013)";
const ADILET = "https://adilet.zan.kz/";

export const CORPUS: LegalChunk[] = [
  {
    id: "lc-52",
    sourceId: "labor-code",
    sourceTitle: LABOR,
    area: "labor",
    article: "Art. 52",
    heading: "Termination of an employment contract at the initiative of the employer",
    text:
      "An employer may terminate an employment contract only on the grounds listed in the Code, for example liquidation of the employer, staff reduction, the employee's inconsistency with the position, or a gross breach of labour duties. The grounds must be documented in an act of the employer, and the employee must be notified in the manner and within the terms set by the Code.",
    url: ADILET,
    effectiveDate: "2016-01-01",
    keywords: ["dismissal", "fired", "termination", "employer", "initiative", "contract", "staff reduction", "уволили", "увольнение", "жұмыстан шығару"],
  },
  {
    id: "lc-68",
    sourceId: "labor-code",
    sourceTitle: LABOR,
    area: "labor",
    article: "Art. 68",
    heading: "Normal duration of working time",
    text:
      "The normal duration of working time may not exceed forty hours per week. Reduced working time applies to certain categories of employees, such as minors and persons working in harmful conditions.",
    url: ADILET,
    effectiveDate: "2016-01-01",
    keywords: ["working hours", "40 hours", "week", "schedule", "рабочее время", "часы", "жұмыс уақыты"],
  },
  {
    id: "lc-77",
    sourceId: "labor-code",
    sourceTitle: LABOR,
    area: "labor",
    article: "Art. 77",
    heading: "Overtime work",
    text:
      "Overtime work is allowed with the written consent of the employee and within the limits established by the Code per day, per month and per year. Overtime must be recorded by the employer and compensated at an increased rate.",
    url: ADILET,
    effectiveDate: "2016-01-01",
    keywords: ["overtime", "extra hours", "late", "weekend work", "сверхурочно", "переработка", "үстеме жұмыс"],
  },
  {
    id: "lc-88",
    sourceId: "labor-code",
    sourceTitle: LABOR,
    area: "labor",
    article: "Art. 88",
    heading: "Annual paid labour leave",
    text:
      "Employees are granted annual paid labour leave with retention of their workplace and average earnings. The basic leave lasts not less than twenty-four calendar days; additional leave may be provided by law, agreements or the employment contract.",
    url: ADILET,
    effectiveDate: "2016-01-01",
    keywords: ["vacation", "leave", "holiday", "24 days", "отпуск", "демалыс"],
  },
  {
    id: "lc-113",
    sourceId: "labor-code",
    sourceTitle: LABOR,
    area: "labor",
    article: "Art. 113",
    heading: "Procedure, place and terms of wage payment",
    text:
      "Wages are paid in money at least once a month, no later than the date fixed in the employment or collective contract. On termination of the employment contract, all amounts due to the employee, including compensation for unused leave, must be paid in full.",
    url: ADILET,
    effectiveDate: "2016-01-01",
    keywords: ["salary", "wage", "not paid", "delay", "payment", "money", "unpaid", "compensation", "зарплата", "не платят", "выплачивают", "выплата", "задержка", "работодатель", "жалақы", "төлемейді"],
  },
  {
    id: "lc-159",
    sourceId: "labor-code",
    sourceTitle: LABOR,
    area: "labor",
    article: "Art. 159",
    heading: "Bodies considering individual labour disputes",
    text:
      "Individual labour disputes are considered by conciliation commissions and, for unresolved issues or where the law permits, by the courts. An employee may also apply to the state labour inspection to report a violation of labour legislation.",
    url: ADILET,
    effectiveDate: "2016-01-01",
    keywords: ["dispute", "court", "complaint", "inspection", "conciliation", "спор", "суд", "жалоба", "дау", "сот"],
  },
  {
    id: "cc-9",
    sourceId: "civil-code",
    sourceTitle: CIVIL + " (General Part)",
    area: "civil",
    article: "Art. 9",
    heading: "Protection of civil rights",
    text:
      "Civil rights are protected by a court and in other ways provided by law, including recognition of the right, restoration of the situation that existed before the violation, compensation for losses and recovery of a penalty.",
    url: ADILET,
    effectiveDate: "1995-03-01",
    keywords: ["rights", "protection", "compensation", "losses", "damages", "защита прав", "убытки", "құқық қорғау"],
  },
  {
    id: "cc-272",
    sourceId: "civil-code",
    sourceTitle: CIVIL + " (General Part)",
    area: "civil",
    article: "Art. 272",
    heading: "General provisions on performance of obligations",
    text:
      "An obligation must be performed properly, in accordance with its terms and the requirements of legislation. A unilateral refusal to perform an obligation is not allowed, except in cases provided by law or the contract.",
    url: ADILET,
    effectiveDate: "1995-03-01",
    keywords: ["contract", "obligation", "breach", "refused", "договор", "обязательство", "шарт", "міндеттеме"],
  },
  {
    id: "cc-540",
    sourceId: "civil-code",
    sourceTitle: CIVIL + " (Special Part)",
    area: "civil",
    article: "Art. 540",
    heading: "Property lease (rent) contract",
    text:
      "Under a property lease contract the lessor undertakes to provide the lessee with property for temporary possession and use for a fee. The rights and duties of the parties, including the return of a deposit and the condition of the property, are determined by the contract and the Code.",
    url: ADILET,
    effectiveDate: "1999-07-01",
    keywords: ["rent", "lease", "apartment", "landlord", "tenant", "deposit", "аренда", "квартира", "арендодатель", "залог", "жалға алу", "пәтер"],
  },
  {
    id: "cp-15",
    sourceId: "consumer-law",
    sourceTitle: CONSUMER,
    area: "consumer",
    article: "Art. 15",
    heading: "Exchange or return of goods of proper quality",
    text:
      "A consumer may exchange or return non-food goods of proper quality within the period set by law if the goods were not used, their presentation and labels are preserved and there is a document confirming the purchase. Certain categories of goods are excluded by the Government list.",
    url: ADILET,
    effectiveDate: "2010-07-04",
    keywords: ["return", "exchange", "shop", "store", "receipt", "вернуть", "обмен", "магазин", "чек", "қайтару", "дүкен"],
  },
  {
    id: "cp-30",
    sourceId: "consumer-law",
    sourceTitle: CONSUMER,
    area: "consumer",
    article: "Art. 30",
    heading: "Rights of the consumer when goods of improper quality are sold",
    text:
      "If defects are found in goods, the consumer may demand, at their choice, replacement with goods of proper quality, a proportionate price reduction, free elimination of defects, or termination of the contract and a refund of the price paid.",
    url: ADILET,
    effectiveDate: "2010-07-04",
    keywords: ["defect", "broken", "faulty", "refund", "warranty", "phone", "брак", "сломался", "возврат денег", "гарантия", "ақау", "сынған"],
  },
  {
    id: "pd-7",
    sourceId: "personal-data-law",
    sourceTitle: PDATA,
    area: "personal_data",
    article: "Art. 7",
    heading: "Collection and processing of personal data",
    text:
      "Personal data are collected and processed with the consent of the subject or their legal representative, except in cases provided by law. The owner or operator must process only the data necessary for the declared purpose.",
    url: ADILET,
    effectiveDate: "2013-11-25",
    keywords: ["personal data", "consent", "privacy", "leak", "персональные данные", "согласие", "дербес деректер"],
  },
];

export const AREA_LABEL: Record<string, string> = {
  labor: "Labour law",
  civil: "Civil law",
  consumer: "Consumer protection",
  personal_data: "Personal data",
  unknown: "Not determined",
};
