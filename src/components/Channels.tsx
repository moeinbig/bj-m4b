import { CHANNELS } from "../data";
import Icon from "./Icon";

// Icon buttons for every contact channel. `only` picks a subset; `compact` hides the labels (footer circles);
// `iconOnly` hides labels while keeping pill buttons (contact section).
export default function Channels({ only, place, compact = false, iconOnly = false }: { only?: string[]; place: string; compact?: boolean; iconOnly?: boolean }) {
  const list = only ? CHANNELS.filter((c) => only.includes(c.id)) : CHANNELS;
  return (
    <ul className={`channels${compact ? " compact" : ""}${iconOnly ? " icon-only" : ""}`}>
      {list.map((c) => (
        <li key={c.id}>
          <a
            href={c.href()}
            className={c.id === "wa" && !compact ? "hot" : undefined}
            {...(c.external ? { target: "_blank", rel: c.id === "ig" || c.id === "in" ? "noopener me" : "noopener" } : {})}
            aria-label={(compact || iconOnly) ? c.label : undefined}
            title={(compact || iconOnly) ? c.label : undefined}
            data-track={`${c.id}:${place}`}
          >
            <Icon name={c.icon} />
            {!compact && !iconOnly && <span>{c.label}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}
