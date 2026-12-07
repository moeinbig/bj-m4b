import { CHECK, PERSON, SERVICES, sms, whatsapp } from "../data";
import Channels from "./Channels";
import Icon from "./Icon";

const fa = (n: number) => n.toLocaleString("fa-IR", { useGrouping: false });
// Copyright year in the Persian calendar, fixed at build time (prerendered), so server and browser agree.
const YEAR = fa(Number(new Intl.DateTimeFormat("en-US-u-ca-persian", { year: "numeric" }).format(new Date()).replace(/\D/g, "")));

const QUICK = [
  { href: "#services", label: "خدمات" },
  { href: "#check", label: CHECK.short },
  { href: "#training", label: "آموزش" },
  { href: "#about", label: "درباره من" },
  { href: "#experience", label: "سوابق" },
  { href: "#work", label: "شروع همکاری" },
];

export default function Footer() {
  return (
    <>
      <footer>
        <div className="wrap foot-grid">
          <div className="foot-brand">
            {/* Two colourways of the bilingual lockup; CSS shows the one that matches the theme. */}
            <img className="lockup on-light" src="/brand/lockup.svg" alt={`${PERSON.name}، behzad jamshidi`} width={220} height={79} loading="lazy" decoding="async" />
            <img className="lockup on-dark" src="/brand/lockup-dark.svg" alt="" width={220} height={79} loading="lazy" decoding="async" />
            <p>{PERSON.role}؛ {PERSON.city}</p>
            <Channels place="footer" compact only={["ig", "in", "tg", "bale", "rubika", "mail"]} />
          </div>
          <nav aria-label="دسترسی سریع">
            <h3>دسترسی سریع</h3>
            <ul>{QUICK.map((q) => <li key={q.href}><a href={q.href}>{q.label}</a></li>)}</ul>
          </nav>
          <nav aria-label="خدمات">
            <h3>خدمات</h3>
            <ul>{SERVICES.map((s) => <li key={s.id}><a href={`#service-${s.id}`}>{s.title}</a></li>)}</ul>
          </nav>
          <div className="foot-contact">
            <h3>تماس</h3>
            <ul>
              <li><Icon name="phone" /><a href={`tel:${PERSON.phone}`} dir="ltr">{PERSON.phoneDisplay}</a></li>
              <li><Icon name="mail" /><a href={`mailto:${PERSON.email}`} dir="ltr">{PERSON.email}</a></li>
              <li><Icon name="pin" />{PERSON.city}</li>
            </ul>
          </div>
        </div>
        <div className="wrap foot-bottom">
          <p>© <span suppressHydrationWarning>{YEAR}</span> {PERSON.name}. همه حقوق این سایت محفوظ است.</p>
          <a href="#main">بازگشت به بالا ↑</a>
        </div>
      </footer>
      <div className="mbar">
        <a className="btn" href={`tel:${PERSON.phone}`} data-track="tel:mbar"><Icon name="phone" />تماس</a>
        <a className="btn" href={sms()} data-track="sms:mbar"><Icon name="sms" />پیامک</a>
        <a className="btn hot" href={whatsapp()} target="_blank" rel="noopener" data-track="wa:mbar"><Icon name="chat" />واتساپ</a>
      </div>
    </>
  );
}
