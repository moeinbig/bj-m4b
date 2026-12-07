import type { CSSProperties } from "react";
import { FAQ, FUNNEL, WORK_STEPS } from "../data";
import Eyebrow from "./Eyebrow";
import Icon from "./Icon";

const fa = (n: number) => n.toLocaleString("fa-IR");

export default function Work() {
  return (
    <section className="work" id="work" data-scene="work" aria-labelledby="work-title">
      <div className="wrap">
        <div className="head">
          <Eyebrow>شروع همکاری</Eyebrow>
          <h2 id="work-title" data-reveal>همکاری از کجا شروع می‌شود؟</h2>
          <p className="lead" data-reveal>دو قدم اول رایگان است. تا عددها را با هم نبینیم، پیشنهادی نمی‌دهم.</p>
        </div>
        <ol className="flow">
          {WORK_STEPS.map((s, i) => (
            <li key={s.title} data-reveal>
              <div className="top-row" aria-hidden="true">
                <span className="n">{fa(i + 1)}</span>
                {s.icon && <span className="ic"><Icon name={s.icon} /></span>}
              </div>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
        {/* A sample purchase path: what "finding where customers drop off" means in step three. */}
        <figure className="leak" data-reveal>
          <figcaption>
            <b>نمونه مسیر خرید یک فروشگاه آنلاین</b>
            <p>از هر ۱۰٬۰۰۰ نفری که تبلیغ را دیدند، ۴۰۰ نفر خریدند. در قدم سوم دنبال همین می‌گردم: کجای مسیر بیشترین مشتری از دست می‌رود.</p>
            <p className="mini-note">عددها نمونه‌اند.</p>
          </figcaption>
          <ul className="mini">
            {FUNNEL.map((row) => (
              <li key={row.label} className={row.leak ? "hit" : undefined}>
                <span>{row.label}</span>
                <span className="tr"><i style={{ "--w": `${row.width}%` } as CSSProperties} /></span>
                <b>{row.value}</b>
              </li>
            ))}
          </ul>
        </figure>
        <div className="faq">
          <h3 data-reveal>سؤال‌های رایج</h3>
          {FAQ.map((f) => (
            <details key={f.q}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
