import { TRAINING, TRAINING_FORMATS, TRAINING_TOPICS } from "../data";
import Eyebrow from "./Eyebrow";
import Icon from "./Icon";

export default function Training() {
  return (
    <section className="training" id="training" data-scene="training" aria-labelledby="training-title">
      <div className="wrap">
        <div className="head">
          <Eyebrow>آموزش</Eyebrow>
          <h2 id="training-title" data-reveal>آموزش برای مدیران و تیم‌ها</h2>
          <p className="lead" data-reveal>دوره‌هایی که از تجربه کار در فروش، بازاریابی و مدیریت تیم آمده‌اند؛ با مثال‌هایی از بازار ایران.</p>
        </div>
        <ul className="formats">
          {TRAINING_FORMATS.map((f) => (
            <li className="glass" key={f.id} data-reveal>
              <span className="ic"><Icon name={f.icon} /></span>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
              <a className="more" href="#request" data-req={f.id === "private" ? "private" : "team"} data-track={`req:training-${f.id}`}>
                {f.id === "public" ? "خبرم کنید" : "درخواست"} <Icon name="arrow" />
              </a>
            </li>
          ))}
        </ul>
        <h3 className="topics-title" data-reveal>موضوع‌ها</h3>
        <ul className="topics" data-reveal>
          {TRAINING_TOPICS.map((t) => (
            <li key={t.id}><Icon name={t.icon} />{t.label}</li>
          ))}
        </ul>
        {TRAINING.photos.length > 0 && (
          <div className="gallery" data-reveal>
            {TRAINING.photos.map((p) => (
              <img key={p.src} src={p.src} alt={p.alt} loading="lazy" decoding="async" />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
