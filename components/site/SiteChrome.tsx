"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { configHasAccounts } from "@/lib/site-flags";
import { AccountArea } from "@/components/AccountArea";

type ChromeProps = { config: SiteConfig; path?: string; currentPath?: string };

function isCurrent(href: string, path: string) {
  const norm = (p: string) => (p.split("?")[0].replace(/\/+$/, "") || "/");
  return norm(href) === norm(path);
}

function NavLinks({ config, path, onPick }: { config: SiteConfig; path: string; onPick?: () => void }) {
  const links = [...config.nav];
  for (const g of config.footerGroups ?? []) for (const l of g.links) if (!links.some((x) => x.href === l.href) && (l.href === "/about/" || l.href === "/contact/")) links.push(l);
  return (
    <>
      {links.map((l) => {
        const current = isCurrent(l.href, path);
        return (
          <a key={l.href} href={l.href} aria-current={current ? "page" : undefined} onClick={onPick}>
            {l.label}
          </a>
        );
      })}
    </>
  );
}

export function SiteHeader({ config, path, currentPath }: ChromeProps) {
  const fromHook = usePathname();
  const here = path ?? currentPath ?? fromHook ?? "/";
  const t = uiStringsFor(config.language);
  const [open, setOpen] = useState(false);
  return (
    <header className="vt-header">
      <div className="vt-container vt-header-row">
        <a className="vt-brand" href="/" aria-label={config.brandName}>
          {config.brandLogo ? <img src={config.brandLogo} alt="" width="34" height="34" /> : null}
          <span>{config.brandName}</span>
        </a>
        <nav className="vt-nav" aria-label={t.siteNav}>
          <NavLinks config={config} path={here} />
        </nav>
        {configHasAccounts(config) ? <span className="vt-account"><AccountArea /></span> : null}
        <a className="vt-header-cta" href="/#tool">
          {t.headerCta}
        </a>
        <button type="button" className="vt-menu-btn" aria-expanded={open} aria-controls="vt-phone-menu" onClick={() => setOpen((v) => !v)}>
          {open ? t.close : t.menu}
        </button>
      </div>
      {open ? (
        <nav id="vt-phone-menu" className="vt-phone-menu" aria-label={t.siteNav}>
          <NavLinks config={config} path={here} onPick={() => setOpen(false)} />
          {configHasAccounts(config) ? <AccountArea layout="list" /> : null}
        </nav>
      ) : null}
    </header>
  );
}

export function SiteFooter({ config }: ChromeProps) {
  const groups = config.footerGroups ?? [];
  return (
    <footer className="vt-footer">
      <div className="vt-container vt-footer-grid">
        <div className="vt-footer-brand">
          <a className="vt-brand" href="/">
            {config.brandLogo ? <img src={config.brandLogo} alt="" width="34" height="34" /> : null}
            <span>{config.brandName}</span>
          </a>
          {config.contactEmail ? (
            <a href={`mailto:${config.contactEmail}`}>{config.contactEmail}</a>
          ) : null}
        </div>
        {groups.map((g) => (
          <div className="vt-footer-group" key={g.title}>
            <p>{g.title}</p>
            <ul>
              {g.links.map((l) => (
                <li key={l.href}>
                  <a href={l.href}>{l.label}</a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      {config.footerNote ? (
        <div className="vt-container">
          <p className="vt-footer-note">{config.footerNote}</p>
        </div>
      ) : null}
    </footer>
  );
}

/** Every page's frame: skip link, header, the page's own body, footer. */
export function PageFrame({ config, path, children }: ChromeProps & { children: ReactNode }) {
  const t = uiStringsFor(config.language);
  return (
    <>
      <a className="vt-skip" href="#vt-main">
        {t.skip}
      </a>
      <SiteHeader config={config} path={path} />
      <main id="vt-main">{children}</main>
      <SiteFooter config={config} />
    </>
  );
}
