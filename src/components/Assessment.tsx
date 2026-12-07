import { useEffect, useMemo, useState } from "react";
import { CHECK, EVALUATION_QUESTIONS as QUESTIONS, RESULT_TIERS, sms, whatsapp } from "../data";
import { track } from "../track";
import Icon from "./Icon";

const fa = (n: number) => Math.round(n).toLocaleString("fa-IR");
const RING = 97.4; // circumference of r=15.5

function Ring({ value, label, big }: { value: number; label: string; big?: boolean }) {
  return (
    <div className={big ? "ring big" : "ring"}>
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle className="rb" cx="18" cy="18" r="15.5" />
        <circle className="rf" cx="18" cy="18" r="15.5" strokeDasharray={RING} strokeDashoffset={RING * (1 - value)} />
      </svg>
      <b>{label}</b>
    </div>
  );
}

// Score is the answers' share of the possible range, mapped to 10–100.
function score(picks: number[]) {
  let total = 0, min = 0, max = 0;
  QUESTIONS.forEach((q, i) => {
    const pts = q.options.map((o) => o.points);
    min += Math.min(...pts);
    max += Math.max(...pts);
    total += q.options[picks[i]]?.points ?? 0;
  });
  return Math.max(10, Math.min(100, Math.round(10 + ((total - min) / Math.max(1, max - min)) * 90)));
}

export default function Assessment() {
  const [step, setStep] = useState(0);
  const [picks, setPicks] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);
  const done = step >= QUESTIONS.length;
  useEffect(() => { if (done) track("check_done"); }, [done]);

  const result = useMemo(() => {
    if (!done) return null;
    const value = score(picks);
    const tier = RESULT_TIERS.find((t) => value >= t.min) ?? RESULT_TIERS[RESULT_TIERS.length - 1];
    // Weakest answers: furthest below that question's best option. Budget is reported, never "weak".
    const weak = QUESTIONS.map((q, i) => {
      const best = Math.max(...q.options.map((o) => o.points));
      const opt = q.options[picks[i]];
      return { q, opt, gap: (best - opt.points) / Math.max(1, best) };
    })
      .filter((w) => w.gap > 0 && !w.q.budget)
      .sort((a, b) => b.gap - a.gap)
      .slice(0, 3);
    const budgetQ = QUESTIONS.findIndex((q) => q.budget);
    const budget = budgetQ >= 0 ? QUESTIONS[budgetQ].options[picks[budgetQ]]?.label : "";
    const message = [
      `سلام آقای جمشیدی، «${CHECK.name}» را در سایت انجام دادم.`,
      `امتیاز: ${fa(value)} از ۱۰۰ (${tier.title})`,
      weak.length ? `ضعیف‌ترین بخش‌ها: ${weak.map((w) => w.q.question).join("، ")}` : "",
      budget ? `بودجه ماهانه رشد: ${budget}` : "",
      "می‌خواهم برای جلسه رایگان وقت بگیرم.",
    ].filter(Boolean).join("\n");
    return { value, tier, weak, message };
  }, [done, picks]);

  const q = QUESTIONS[Math.min(step, QUESTIONS.length - 1)];
  const picked = picks[step];

  const choose = (i: number) => {
    if (!picks.length) track("check_start");
    const next = picks.slice();
    next[step] = i;
    setPicks(next);
  };
  const restart = () => { setPicks([]); setStep(0); setCopied(false); };
  const copyResult = async () => {
    if (!result) return;
    track("cta", { c: "copy", p: "result" });
    try {
      await navigator.clipboard.writeText(result.message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch { /* clipboard blocked: the buttons above still carry the text */ }
  };

  return (
    <section id="check" data-scene="check" aria-labelledby="check-title">
      <div className="wrap">
        <div className="check-head">
          <p className="kicker" data-reveal>کسب‌وکار شما کجا مشتری از دست می‌دهد؟</p>
          <h2 id="check-title" data-reveal>{CHECK.name}</h2>
          <p className="lead" data-reveal>۱۲ سؤال کوتاه، حدود دو دقیقه. آخرش ضعیف‌ترین بخش‌های کارتان را می‌بینید و اگر خواستید، نتیجه را برایم می‌فرستید تا در یک جلسه یک‌ساعته رایگان، حضوری یا آنلاین، درباره‌اش حرف بزنیم.</p>
        </div>

        <div className="quiz glass">
          {!result ? (
            <>
              <div className="qhead">
                <Ring value={(step + 1) / QUESTIONS.length} label={`${fa(step + 1)}/${fa(QUESTIONS.length)}`} />
                <h3 id="q-title">{q.question}</h3>
              </div>
              <div className="opts" role="group" aria-labelledby="q-title">
                {q.options.map((o, i) => (
                  <button key={o.label} type="button" aria-pressed={picked === i} onClick={() => choose(i)}>
                    {o.label}
                  </button>
                ))}
              </div>
              <div aria-live="polite">{picked !== undefined && <p className="fb">{q.options[picked].feedback}</p>}</div>
              <div className="qfoot">
                <span>جواب‌ها جایی ذخیره یا ارسال نمی‌شود.</span>
                <div className="nav">
                  {step > 0 && (
                    <button className="btn small" type="button" onClick={() => setStep(step - 1)}>قبلی</button>
                  )}
                  <button className="btn small hot" type="button" disabled={picked === undefined} onClick={() => setStep(step + 1)}>
                    {step === QUESTIONS.length - 1 ? "دیدن نتیجه" : "سؤال بعد"}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="result">
              <div className="result-top">
                <Ring value={result.value / 100} label={fa(result.value)} big />
                <div>
                  <small>امتیاز شما از ۱۰۰</small>
                  <h3>{result.tier.title}</h3>
                </div>
              </div>
              <p>{result.tier.text}</p>
              {result.weak.length > 0 && (
                <ul className="weak">
                  {result.weak.map((w) => (
                    <li key={w.q.id}><b>{w.q.question}</b>{w.opt.feedback}</li>
                  ))}
                </ul>
              )}
              <div className="ctas" style={{ marginTop: 0 }}>
                <a className="btn hot" href={whatsapp(result.message)} target="_blank" rel="noopener" data-track="wa:result">
                  <Icon name="chat" />
                  فرستادن نتیجه در واتساپ
                </a>
                <a className="btn" href={sms(result.message)} data-track="sms:result">
                  <Icon name="sms" />
                  فرستادن با پیامک
                </a>
                <button className="btn" type="button" onClick={copyResult} aria-live="polite">
                  <Icon name="copy" />
                  {copied ? "کپی شد" : "کپی متن نتیجه"}
                </button>
                <button className="btn ghost" type="button" onClick={restart}>
                  <Icon name="refresh" />
                  از اول
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
