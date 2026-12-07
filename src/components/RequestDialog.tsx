import { useEffect, useRef } from "react";
import Icon from "./Icon";
import RequestForm from "./RequestForm";

// The header's "request a consultation" opens this dialog with the request form (consultation preselected).
export default function RequestDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const open = () => {
      const d = ref.current;
      if (d && !d.open) d.showModal();
    };
    addEventListener("bj:request", open);
    return () => removeEventListener("bj:request", open);
  }, []);
  const close = () => ref.current?.close();
  return (
    <dialog className="req-dialog" ref={ref} aria-labelledby="dlg-request-title" onClick={(e) => { if (e.target === ref.current) close(); }}>
      <button className="dlg-close" type="button" onClick={close} aria-label="بستن"><Icon name="x" /></button>
      <RequestForm idPrefix="dlg" initialType="growth" />
    </dialog>
  );
}
