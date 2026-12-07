import { CHECK, CLIENTS, HERO, whatsapp } from "../data";
import Icon from "./Icon";

export default function Hero() {
  return (
    <section className="hero" data-scene="hero" aria-labelledby="hero-title">
      <div className="wrap">
        <div className="hero-text">
          <h1 id="hero-title">
            <span className="who">{HERO.who}</span>
            <span className="big">
              {HERO.lines.map((line) => (
                <span className="ln" key={line}><span>{line}</span></span>
              ))}
            </span>
          </h1>
          <p className="lead">{HERO.lead}</p>
          <div className="ctas">
            {/* Same request dialog as the header button; without JavaScript it is a plain link to the form. */}
            <a className="btn hot" href="#request" data-track="req:hero" onClick={(e) => { e.preventDefault(); dispatchEvent(new CustomEvent("bj:request")); }}>
              <Icon name="calendar" />
              رزرو جلسه رایگان
            </a>
            <a className="btn" href="#check" data-track="check:hero">{CHECK.name}</a>
          </div>
          <p className="cta-note">
            یک ساعت، رایگان، حضوری یا آنلاین. یا مستقیم{" "}
            <a href={whatsapp()} target="_blank" rel="noopener" data-track="wa:hero">در واتساپ پیام بدهید</a>.
          </p>
        </div>
        <div className="marquee">
          <span>سابقه کار و همکاری با</span>
          <div className="mask">
            <ul>
              {[0, 1].map((copy) =>
                CLIENTS.map((c) => (
                  <li key={`${copy}-${c.logo}`} aria-hidden={copy === 1 || undefined}>
                    <img src={c.logo} alt={copy ? "" : c.name} width={c.width} height={c.height} decoding="async" className={c.tone ? `tone-${c.tone}` : undefined} style={{ height: `${c.h}px` }} />
                  </li>
                )),
              )}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
