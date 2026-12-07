import { CHECK, PERSON } from "../data";
import BrandMark from "./BrandMark";
import Icon from "./Icon";

export const NAV = [
  { href: "#services", label: "خدمات" },
  { href: "#check", label: CHECK.short },
  { href: "#training", label: "آموزش" },
  { href: "#about", label: "درباره من" },
  { href: "#experience", label: "سوابق" },
  { href: "#work", label: "همکاری" },
  { href: "#contact", label: "تماس" },
];

export default function Header({ onToggleTheme }: { onToggleTheme: () => void }) {
  return (
    <header className="top">
      <div className="bar glass">
        <a className="brand" href="#main" aria-label={PERSON.name}>
          <BrandMark />
          <span className="bn">{PERSON.name}</span>
        </a>
        <nav aria-label="بخش‌های سایت">
          {NAV.map((item) => (
            <a key={item.href} href={item.href}>{item.label}</a>
          ))}
        </nav>
        <a className="theme ig" href={PERSON.socials.instagram} target="_blank" rel="noopener me" aria-label="اینستاگرام @behzad.jam" data-track="ig:header">
          <Icon name="instagram" />
        </a>
        <button className="theme" type="button" onClick={onToggleTheme} aria-label="تغییر حالت روشن و تیره">
          <Icon name="sun" />
          <Icon name="moon" />
        </button>
        {/* Without JavaScript this is a plain link to the form; with it, the form opens in a dialog. */}
        <a className="btn hot" href="#request" data-track="req:header" onClick={(e) => { e.preventDefault(); dispatchEvent(new CustomEvent("bj:request")); }}>
          <Icon name="calendar" />
          <span className="t">درخواست مشاوره</span>
        </a>
      </div>
    </header>
  );
}
