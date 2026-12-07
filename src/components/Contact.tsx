import { useState } from "react";
import { PERSON } from "../data";
import type { IconName } from "../types";
import Channels from "./Channels";
import Eyebrow from "./Eyebrow";
import Icon from "./Icon";
import RequestForm from "./RequestForm";

function CopyRow({ icon, label, display, value }: { icon: IconName; label: string; display: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      // Clipboard blocked: the value stays visible and selectable.
    }
  };
  return (
    <button className="copy glass" type="button" onClick={copy}>
      <span className="ic" aria-hidden="true"><Icon name={icon} /></span>
      <span className="val"><small>{label}</small><strong>{display}</strong></span>
      <span className="lbl" aria-live="polite"><Icon name="copy" />{copied ? "کپی شد" : "کپی"}</span>
    </button>
  );
}

export default function Contact() {
  return (
    <section className="contact" id="contact" data-scene="contact" aria-labelledby="contact-title">
      <div className="wrap">
        <div>
          <Eyebrow>تماس</Eyebrow>
          <h2 id="contact-title" data-reveal>از یک پیام شروع کنیم</h2>
          <p className="lead" data-reveal>بگویید چه می‌فروشید و کجا گیر کرده‌اید؛ برای مشاوره، جلسه کلینیکی یا آموزش.</p>
          <RequestForm />
          <p className="or">یا مستقیم پیام بدهید:</p>
          <Channels place="contact" iconOnly />
        </div>
        <div className="direct">
          <CopyRow icon="phone" label="تلفن" display={PERSON.phoneDisplay} value={PERSON.phone} />
          <CopyRow icon="mail" label="ایمیل" display={PERSON.email} value={PERSON.email} />
        </div>
      </div>
    </section>
  );
}
