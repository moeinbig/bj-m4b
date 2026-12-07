import { SERVICES, whatsapp } from "../data";
import Eyebrow from "./Eyebrow";
import Icon from "./Icon";

export default function Services() {
  return (
    <section id="services" data-scene="services" aria-labelledby="services-title">
      <div className="wrap">
        <div className="head">
          <Eyebrow>خدمات</Eyebrow>
          <h2 id="services-title" data-reveal>کارهایی که انجام می‌دهم</h2>
          <p className="lead" data-reveal>هر همکاری با یک جلسه بررسی شروع می‌شود. بعد معلوم می‌شود کدام‌یک از این‌ها لازم است.</p>
        </div>
        <div className="svc-grid">
          {SERVICES.map((s) => (
            <article className="svc glass" key={s.id} id={`service-${s.id}`} data-reveal>
              <div className="ic"><Icon name={s.icon} /></div>
              <h3>{s.title}</h3>
              <p>{s.description}</p>
              <ul className="chips">
                {s.deliverables.map((d) => <li key={d}>{d}</li>)}
              </ul>
            </article>
          ))}
          <article className="svc end glass" data-reveal>
            <div>
              <h3>نمی‌دانید کدام لازم است؟</h3>
              <p>طبیعی است. جلسه اول برای همین است؛ یک ساعت، رایگان، حضوری یا آنلاین.</p>
            </div>
            <a className="btn hot" href={whatsapp()} target="_blank" rel="noopener" data-track="wa:services">
              <Icon name="chat" />
              شروع گفت‌وگو
            </a>
          </article>
        </div>
      </div>
    </section>
  );
}
