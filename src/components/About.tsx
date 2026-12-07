import { ABOUT, CREDENTIALS, PERSON } from "../data";
import BrandMark from "./BrandMark";
import Icon from "./Icon";

export default function About() {
  return (
    <section className="about" id="about" data-scene="about" aria-labelledby="about-title">
      <div className="wrap about-grid">
        <figure className="portrait" data-reveal>
          {ABOUT.photo ? (
            <img src={ABOUT.photo} alt={`عکس ${PERSON.name}`} width={880} height={1100} loading="lazy" decoding="async" />
          ) : (
            <div className="monogram" aria-hidden="true"><BrandMark /></div>
          )}
          <figcaption>
            <b>{PERSON.name}</b>
            <span>{PERSON.role}</span>
          </figcaption>
        </figure>
        <div className="about-text">
          <h2 id="about-title" data-reveal>درباره من</h2>
          {ABOUT.paragraphs.map((p) => <p className="lead" key={p.slice(0, 24)} data-reveal>{p}</p>)}
          <h3 className="creds-title" data-reveal>مدارک، آموزش و سخنرانی</h3>
          <ul className="creds">
            {CREDENTIALS.map((c) => (
              <li key={c.title} data-reveal>
                {c.icon && <span className="ic" aria-hidden="true"><Icon name={c.icon} /></span>}
                <small>{c.kind}</small>
                <b>{c.title}</b>
                {c.text && <span>{c.text}</span>}
              </li>
            ))}
          </ul>
          <a className="ig-card glass" href={PERSON.socials.instagram} target="_blank" rel="noopener me" data-track="ig:about" data-reveal>
            <span className="ic"><Icon name="instagram" /></span>
            <span className="txt">
              <b dir="ltr">@behzad.jam</b>
              <span>نکته‌های کوتاه درباره فروش، تبلیغات و رشد کسب‌وکار.</span>
            </span>
            <span className="go">دنبال کردن <Icon name="arrow" /></span>
          </a>
        </div>
      </div>
    </section>
  );
}
