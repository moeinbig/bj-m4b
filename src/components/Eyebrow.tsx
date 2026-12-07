import Icon from "./Icon";

// Small section label with the power symbol: the brand's one repeated graphic motif.
export default function Eyebrow({ children }: { children: string }) {
  return (
    <p className="eyebrow" data-reveal>
      <Icon name="power" />
      {children}
    </p>
  );
}
