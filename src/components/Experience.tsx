import { CLIENTS, EXPERIENCES } from "../data";
import Eyebrow from "./Eyebrow";

export default function Experience() {
  return (
    <section id="experience" data-scene="experience" aria-labelledby="experience-title">
      <div className="wrap exp-grid">
        <div className="head">
          <Eyebrow>سوابق</Eyebrow>
          <h2 id="experience-title" data-reveal>مسیر کاری</h2>
          <p className="lead" data-reveal>از پشتیبانی فنی تا مدیرعاملی یک شرکت پرداخت. روی هر مورد بزنید تا جزئیاتش را ببینید.</p>
        </div>
        <ol className="tl">
          {EXPERIENCES.map((x) => (
            <li key={x.id}>
              <details>
                <summary>
                  <span className={x.current ? "when now" : "when"}>{x.period}</span>
                  <span className="what">{x.role} <span>{x.org}</span></span>
                  {x.logo && <img src={x.logo} alt="" height={24} loading="lazy" decoding="async" className={CLIENTS.find((c) => c.logo === x.logo)?.tone ? "tone-gray" : undefined} style={{ height: `${Math.round((CLIENTS.find((c) => c.logo === x.logo)?.h ?? 26) * 0.85)}px` }} />}
                </summary>
                <div className="body">
                  {x.description}
                  <ul>
                    {x.highlights.map((h) => <li key={h}>{h}</li>)}
                  </ul>
                </div>
              </details>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
