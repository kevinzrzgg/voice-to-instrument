import type { ReactNode } from "react";
import { prose, type Section } from "@/lib/prose";

export function Prose({ text }: { text: string }) {
  const paragraphs = text.split(/\n{2,}/).filter(Boolean);
  return <>{paragraphs.map((p, i) => <p key={i}>{prose(p)}</p>)}</>;
}

type Loose = { id?: string; title?: string; body?: string; items?: { title: string; body: string }[]; steps?: { title: string; body: string }[]; table?: { caption?: string; columns: string[]; rows: { cells: string[] }[] }; image?: { src: string; alt?: string } };

/** A content section's table, steps or items. */
export function SectionParts({ s }: { s: Loose }) {
  const table = s.table;
  if (table) {
    return (
      <div className="vt-table-wrap">
        <table>
          {table.caption ? <caption>{table.caption}</caption> : null}
          <thead>
            <tr>
              {table.columns.map((c) => (
                <th key={c} scope="col">{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((r, i) => (
              <tr key={i}>
                {r.cells.map((c, j) => (j === 0 ? <th key={j} scope="row">{prose(c)}</th> : <td key={j}>{prose(c)}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  const rows = s.steps ?? s.items ?? [];
  if (!rows.length) return null;
  const ordered = Boolean(s.steps);
  return (
    <ol className={ordered ? "vt-in-list vt-in-steps" : "vt-in-list"}>
      {rows.map((it, i) => (
        <li key={it.title}>
          {ordered ? <span className="vt-in-num" aria-hidden="true">{i + 1}</span> : null}
          <div>
            <h3>{it.title}</h3>
            <p>{prose(it.body)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function Body({ s }: { s: Loose }) {
  if (!s.body) return null;
  return <Prose text={s.body} />;
}

/** A page's first band: its title, one sentence, and its actions. */
export function PageHero({ title, text, children }: { title: string; text?: string; children?: ReactNode }) {
  return (
    <header className="vt-in-hero">
      <h1>{title}</h1>
      {text ? <p className="vt-in-lede">{prose(text)}</p> : null}
      {children ? <div className="vt-in-actions">{children}</div> : null}
    </header>
  );
}

export function CtaLink({ href, children, quiet }: { href: string; children: ReactNode; quiet?: boolean }) {
  return (
    <a className={quiet ? "vt-btn vt-btn-quiet" : "vt-btn vt-btn-secondary"} href={href}>
      {children}
    </a>
  );
}

export type { Section, Loose };
