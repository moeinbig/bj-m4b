import { useEffect, useMemo, useState, type FormEvent, type MouseEvent } from "react";
import { REQUEST_TYPES, TRAINING_TOPICS, sms, whatsapp } from "../data";
import { source, track } from "../track";
import Icon from "./Icon";

const MODES = ["حضوری", "آنلاین", "فرقی ندارد"];
const SOURCE_NOTE: Record<string, string> = { ig: "از اینستاگرام" };

// Builds a ready-to-send message from a few choices; sending happens in the visitor's own app.
export default function RequestForm({ idPrefix = "req", initialType = "" }: { idPrefix?: string; initialType?: string }) {
  const [type, setType] = useState(initialType);
  const [topic, setTopic] = useState("");
  const [name, setName] = useState("");
  const [biz, setBiz] = useState("");
  const [mode, setMode] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [src, setSrc] = useState("");

  // Client-only: the source tag must not change the server-rendered markup.
  useEffect(() => setSrc(source()), []);

  // "Request" links elsewhere on the page ([data-req]) preselect a type.
  useEffect(() => {
    const onClick = (e: globalThis.MouseEvent) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>("[data-req]");
      if (el?.dataset.req) setType(el.dataset.req);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  const current = REQUEST_TYPES.find((t) => t.id === type);
  const message = useMemo(() => {
    const lines = [
      "سلام آقای جمشیدی،",
      current ? `درخواست: ${current.label}` : "",
      current?.training && topic ? `موضوع آموزش: ${topic}` : "",
      name.trim() ? `نام: ${name.trim()}` : "",
      biz.trim() ? `کسب‌وکار: ${biz.trim()}` : "",
      mode ? `ترجیح جلسه: ${mode}` : "",
      note.trim() ? `توضیح: ${note.trim()}` : "",
      SOURCE_NOTE[src] ? `(${SOURCE_NOTE[src]})` : "",
    ];
    return lines.filter(Boolean).join("\n");
  }, [current, topic, name, biz, mode, note, src]);

  const check = () => {
    if (!type) return "نوع درخواست را انتخاب کنید.";
    if (!name.trim()) return "نامتان را بنویسید.";
    return "";
  };
  // Once an error is showing, re-check as the visitor fixes it.
  useEffect(() => { if (error) setError(check()); }, [type, name]); // eslint-disable-line react-hooks/exhaustive-deps

  const guard = (channel: string) => (e: MouseEvent) => {
    const problem = check();
    setError(problem);
    if (problem) {
      e.preventDefault();
      return;
    }
    track("cta", { c: channel, p: `form-${type}` });
  };
  const copy = async () => {
    const problem = check();
    setError(problem);
    if (problem) return;
    track("cta", { c: "copy", p: `form-${type}` });
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch { /* clipboard blocked: the send buttons still carry the text */ }
  };
  const onSubmit = (e: FormEvent) => e.preventDefault();

  return (
    <form className="request glass" id={idPrefix === "req" ? "request" : `${idPrefix}-request`} onSubmit={onSubmit} noValidate aria-labelledby={`${idPrefix}-request-title`}>
      <h3 id={`${idPrefix}-request-title`}>{idPrefix === "req" ? "فرم درخواست" : "درخواست مشاوره"}</h3>
      <fieldset>
        <legend>درخواست شما درباره چیست؟</legend>
        <div className="choices">
          {REQUEST_TYPES.map((t) => (
            <label key={t.id} className={type === t.id ? "on" : undefined}>
              <input type="radio" name={`${idPrefix}-type`} id={`${idPrefix}-${t.id}`} value={t.id} checked={type === t.id} onChange={() => setType(t.id)} />
              <b>{t.label}</b>
              <small>{t.hint}</small>
            </label>
          ))}
        </div>
      </fieldset>
      {current?.training && (
        <label className="field">
          <span>موضوع آموزش</span>
          <select id={`${idPrefix}-topic`} value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="">انتخاب کنید (اختیاری)</option>
            {TRAINING_TOPICS.map((t) => <option key={t.id} value={t.label}>{t.label}</option>)}
            <option value="چند موضوع با هم">چند موضوع با هم</option>
          </select>
        </label>
      )}
      <div className="row">
        <label className="field">
          <span>نام و نام خانوادگی</span>
          <input id={`${idPrefix}-name`} type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label className="field">
          <span>نام کسب‌وکار <small>(اختیاری)</small></span>
          <input id={`${idPrefix}-biz`} type="text" autoComplete="organization" value={biz} onChange={(e) => setBiz(e.target.value)} />
        </label>
      </div>
      <fieldset>
        <legend>جلسه را چطور ترجیح می‌دهید؟</legend>
        <div className="pills">
          {MODES.map((m) => (
            <label key={m} className={mode === m ? "on" : undefined}>
              <input type="radio" name={`${idPrefix}-mode`} id={`${idPrefix}-mode-${m}`} value={m} checked={mode === m} onChange={() => setMode(m)} />
              {m}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>توضیح کوتاه <small>(اختیاری)</small></span>
        <textarea id={`${idPrefix}-note`} rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="در یکی دو جمله بگویید چه می‌فروشید و کجا گیر کرده‌اید." />
      </label>
      <p className="err" role="alert">{error}</p>
      <div className="ctas">
        <a className="btn hot" href={whatsapp(message)} target="_blank" rel="noopener" data-tagged="1" onClick={guard("wa")}>
          <Icon name="chat" />ارسال در واتساپ
        </a>
        <a className="btn" href={sms(message)} data-tagged="1" onClick={guard("sms")}>
          <Icon name="sms" />ارسال با پیامک
        </a>
        <button className="btn ghost" type="button" onClick={copy} aria-live="polite">
          <Icon name="copy" />{copied ? "کپی شد" : "کپی متن"}
        </button>
      </div>
      <p className="form-note">چیزی روی سایت ذخیره نمی‌شود؛ پیام از پیام‌رسان خودتان فرستاده می‌شود.</p>
    </form>
  );
}
