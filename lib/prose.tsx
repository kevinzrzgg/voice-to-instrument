import type { ReactNode } from "react";

// Approved copy is markdown-lite: [text](href) links and **bold** words.
// Rendered to real elements so every link in content/*.json is a link on the page.
export function prose(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    if (m[1]) {
      const external = /^https?:\/\//.test(m[2]);
      out.push(
        <a key={k++} href={m[2]} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {m[1]}
        </a>,
      );
    } else out.push(<strong key={k++}>{m[3]}</strong>);
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export type Section = NonNullable<ReturnType<typeof firstSection>>;
declare function firstSection(): { id: string; title: string; body: string; items?: { title: string; body: string }[]; steps?: { title: string; body: string }[]; table?: { caption?: string; columns: string[]; rows: { cells: string[]; status?: string }[] }; image?: unknown } | undefined;
