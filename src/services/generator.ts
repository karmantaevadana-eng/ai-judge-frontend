import type { AnalysisResult, Lang, LegalArea } from "../types";
import type { RetrievalOutcome } from "./retrieval";

/**
 * Demo-mode answer composer. In production the backend sends the retrieved
 * passages to the LLM with a constrained prompt (answer only from context,
 * cite every claim, abstain when context is insufficient). The demo composes
 * the answer from templates so that every statement maps to a citation.
 */

type Tpl = { summary: (arts: string) => string; steps: string[] };

const T: Record<Lang, Record<LegalArea | "none", Tpl>> = {
  en: {
    labor: {
      summary: (a) =>
        `Your situation concerns labour relations. Based on ${a}, the employer must follow the grounds and procedure set by the Labour Code, and all amounts due to you must be paid in full and on time.`,
      steps: [
        "Collect your employment contract, the employer's order and any payslips or bank statements.",
        "Send the employer a written claim and keep a copy with the date of receipt.",
        "If the issue is not resolved, apply to the conciliation commission or the state labour inspection.",
        "As a last step, file a claim in court within the time limits set by law.",
      ],
    },
    civil: {
      summary: (a) =>
        `Your situation concerns a civil-law contract. According to ${a}, obligations must be performed properly and a party may not refuse them unilaterally unless the law or the contract allows it.`,
      steps: [
        "Re-read the contract and find the clauses about payment, deposit and termination.",
        "Gather evidence: receipts, messages, photos of the property.",
        "Send a written claim to the other party proposing a deadline for resolution.",
        "If there is no answer, you may apply to court to protect your rights.",
      ],
    },
    consumer: {
      summary: (a) =>
        `Your situation concerns consumer rights. Under ${a}, if a product has defects you may choose replacement, a price reduction, free repair or a refund.`,
      steps: [
        "Keep the receipt, packaging and warranty card.",
        "Submit a written claim to the seller, stating which remedy you choose.",
        "If the seller refuses, contact the consumer protection authority.",
        "You may also go to court and claim a penalty for delay.",
      ],
    },
    personal_data: {
      summary: (a) =>
        `Your situation concerns personal data. According to ${a}, data may be collected and processed only with your consent and only to the extent necessary.`,
      steps: [
        "Ask the organisation in writing what data about you is processed and on what basis.",
        "Withdraw consent or demand deletion of unnecessary data.",
        "If the violation continues, file a complaint with the authorised body.",
      ],
    },
    none: { summary: () => "", steps: [] },
  },
  ru: {
    labor: {
      summary: (a) =>
        `Ваша ситуация относится к трудовым отношениям. Согласно ${a}, работодатель обязан соблюдать основания и порядок, установленные Трудовым кодексом, а все причитающиеся выплаты должны быть произведены полностью и в срок.`,
      steps: [
        "Соберите трудовой договор, приказ работодателя, расчётные листы или выписки.",
        "Направьте работодателю письменную претензию и сохраните копию с отметкой о получении.",
        "Если вопрос не решён — обратитесь в согласительную комиссию или в трудовую инспекцию.",
        "В крайнем случае подайте иск в суд в установленные законом сроки.",
      ],
    },
    civil: {
      summary: (a) =>
        `Ваша ситуация связана с гражданско-правовым договором. Согласно ${a}, обязательства должны исполняться надлежащим образом, односторонний отказ не допускается, если иное не предусмотрено законом или договором.`,
      steps: [
        "Перечитайте договор: условия об оплате, залоге и расторжении.",
        "Соберите доказательства: квитанции, переписку, фото.",
        "Направьте другой стороне письменную претензию со сроком ответа.",
        "При отсутствии ответа обратитесь в суд за защитой прав.",
      ],
    },
    consumer: {
      summary: (a) =>
        `Ваша ситуация касается прав потребителя. Согласно ${a}, при обнаружении недостатков вы вправе выбрать замену товара, уменьшение цены, бесплатный ремонт или возврат денег.`,
      steps: [
        "Сохраните чек, упаковку и гарантийный талон.",
        "Подайте продавцу письменную претензию с выбранным требованием.",
        "При отказе обратитесь в орган по защите прав потребителей.",
        "Также можно обратиться в суд и взыскать неустойку.",
      ],
    },
    personal_data: {
      summary: (a) =>
        `Ваша ситуация касается персональных данных. Согласно ${a}, данные собираются и обрабатываются только с вашего согласия и в необходимом объёме.`,
      steps: [
        "Запросите письменно, какие ваши данные обрабатываются и на каком основании.",
        "Отзовите согласие или потребуйте удалить лишние данные.",
        "При продолжении нарушения подайте жалобу в уполномоченный орган.",
      ],
    },
    none: { summary: () => "", steps: [] },
  },
  kk: {
    labor: {
      summary: (a) =>
        `Сіздің жағдайыңыз еңбек қатынастарына қатысты. ${a} сәйкес жұмыс беруші Еңбек кодексінде белгіленген негіздер мен тәртіпті сақтауға міндетті, ал тиесілі төлемдердің барлығы толық әрі уақытында төленуі тиіс.`,
      steps: [
        "Еңбек шартын, жұмыс берушінің бұйрығын және жалақы туралы құжаттарды жинаңыз.",
        "Жұмыс берушіге жазбаша талап жіберіп, көшірмесін сақтаңыз.",
        "Мәселе шешілмесе, келісім комиссиясына немесе еңбек инспекциясына жүгініңіз.",
        "Соңғы қадам ретінде заңда белгіленген мерзімде сотқа талап арыз беріңіз.",
      ],
    },
    civil: {
      summary: (a) =>
        `Сіздің жағдайыңыз азаматтық-құқықтық шартқа қатысты. ${a} сәйкес міндеттемелер тиісінше орындалуы керек және біржақты бас тартуға жол берілмейді.`,
      steps: [
        "Шарттағы төлем, кепіл және бұзу туралы талаптарды қайта оқыңыз.",
        "Дәлелдерді жинаңыз: түбіртектер, хат алмасу, фотосуреттер.",
        "Екінші тарапқа жауап беру мерзімі көрсетілген жазбаша талап жіберіңіз.",
        "Жауап болмаса, құқықтарыңызды қорғау үшін сотқа жүгініңіз.",
      ],
    },
    consumer: {
      summary: (a) =>
        `Сіздің жағдайыңыз тұтынушы құқықтарына қатысты. ${a} сәйкес тауарда ақау болса, ауыстыруды, бағаны төмендетуді, тегін жөндеуді немесе ақшаны қайтаруды таңдай аласыз.`,
      steps: [
        "Чекті, қорапты және кепілдік талонын сақтаңыз.",
        "Сатушыға таңдаған талабыңызбен жазбаша талап беріңіз.",
        "Бас тартса, тұтынушылар құқықтарын қорғау органына жүгініңіз.",
        "Сондай-ақ сотқа жүгініп, тұрақсыздық айыбын өндіріп алуға болады.",
      ],
    },
    personal_data: {
      summary: (a) =>
        `Сіздің жағдайыңыз дербес деректерге қатысты. ${a} сәйкес деректер тек сіздің келісіміңізбен және қажетті көлемде жиналады.`,
      steps: [
        "Қандай деректеріңіз қай негізде өңделетінін жазбаша сұраңыз.",
        "Келісімді кері қайтарып алыңыз немесе артық деректерді жоюды талап етіңіз.",
        "Бұзушылық жалғасса, уәкілетті органға шағым беріңіз.",
      ],
    },
    none: { summary: () => "", steps: [] },
  },
};

export function composeAnswer(outcome: RetrievalOutcome, lang: Lang): AnalysisResult {
  const id = `res-${Date.now().toString(36)}`;
  const base = {
    id,
    modelVersion: "ai-judge-rag-demo-1.0 (T=0.1)",
    generatedAt: new Date().toISOString(),
  };
  if (outcome.insufficient || outcome.area === "unknown") {
    return {
      ...base,
      summary: "",
      steps: [],
      citations: outcome.citations,
      insufficientContext: true,
      confidence: outcome.topScore,
    };
  }
  const used = outcome.citations.filter((c) => c.chunk.area === outcome.area).slice(0, 3);
  const arts = used.map((c) => `${c.chunk.article} [${shortSource(c.chunk.sourceId)}]`).join(", ");
  const tpl = T[lang][outcome.area];
  return {
    ...base,
    summary: tpl.summary(arts),
    steps: tpl.steps,
    citations: used,
    insufficientContext: false,
    confidence: Math.min(0.97, 0.55 + outcome.topScore / 2),
  };
}

export function shortSource(sourceId: string): string {
  switch (sourceId) {
    case "labor-code":
      return "Labour Code RK";
    case "civil-code":
      return "Civil Code RK";
    case "consumer-law":
      return "Consumer Rights Law RK";
    case "personal-data-law":
      return "Personal Data Law RK";
    default:
      return sourceId;
  }
}

export function followUpAnswer(question: string, result: AnalysisResult | undefined, lang: Lang): string {
  const q = question.toLowerCase();
  const art = result?.citations[0]?.chunk;
  const msgs: Record<Lang, { deadline: string; doc: string; generic: string; none: string }> = {
    en: {
      deadline: "Time limits depend on the type of dispute. Check the procedural articles and do not delay your written claim. A specialist can confirm the exact deadline.",
      doc: "Yes — written evidence (contract, orders, receipts, correspondence) strengthens your position. You can attach it to this request.",
      generic: `Based on ${art ? `${art.article} — ${art.heading}` : "the cited sources"}, the answer above still applies. For a binding conclusion, request a specialist review.`,
      none: "I cannot answer this reliably from the verified sources. Please consult a qualified lawyer.",
    },
    ru: {
      deadline: "Сроки зависят от вида спора. Проверьте процессуальные статьи и не откладывайте письменную претензию. Точный срок подтвердит юрист.",
      doc: "Да — письменные доказательства (договор, приказы, чеки, переписка) усиливают вашу позицию. Их можно прикрепить к этому запросу.",
      generic: `Исходя из ${art ? `${art.article} — ${art.heading}` : "указанных источников"}, разъяснение выше остаётся актуальным. Для окончательного вывода передайте запрос юристу.`,
      none: "Не могу надёжно ответить на основе проверенных источников. Обратитесь к квалифицированному юристу.",
    },
    kk: {
      deadline: "Мерзімдер дау түріне байланысты. Іс жүргізу баптарын тексеріп, жазбаша талапты кешіктірмеңіз. Нақты мерзімді заңгер растайды.",
      doc: "Иә — жазбаша дәлелдер (шарт, бұйрықтар, чектер, хаттар) ұстанымыңызды күшейтеді. Оларды осы сұрауға тіркеуге болады.",
      generic: `${art ? `${art.article} — ${art.heading}` : "Көрсетілген көздер"} негізінде жоғарыдағы түсініктеме өзекті. Түпкілікті қорытынды үшін заңгерге жіберіңіз.`,
      none: "Тексерілген көздер негізінде сенімді жауап бере алмаймын. Білікті заңгерге жүгініңіз.",
    },
  };
  const m = msgs[lang];
  if (!result || result.insufficientContext) return m.none;
  if (/(срок|deadline|when|мерзім|time limit|сколько дней)/.test(q)) return m.deadline;
  if (/(document|evidence|доказ|документ|құжат|дәлел)/.test(q)) return m.doc;
  return m.generic;
}
