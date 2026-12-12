"use client";

import { usePathname } from "next/navigation";
import { Footer, Header } from "@/components/Layout";
import { SiteEvents } from "@/components/SiteEvents";
import type { SiteConfig } from "@/lib/site-config";
import { siteConfig as defaultConfig } from "@/lib/site-config";

const NAV = [
  { label: "Hum to Piano", href: "/hum-to-piano/" },
  { label: "Voice to MIDI", href: "/voice-to-midi/" },
  { label: "Pricing", href: "/pricing/" },
  { label: "About", href: "/about/" },
  { label: "Contact", href: "/contact/" },
];

function current(path: string, href: string): boolean {
  const here = path.replace(/\/+$/, "") || "/";
  const target = href.replace(/\/+$/, "") || "/";
  return here === target;
}

function ChromeLink({ href, label, path }: { href: string; label: string; path: string }) {
  return (
    <a href={href} aria-current={current(path, href) ? "page" : undefined}>
      {label}
    </a>
  );
}

export function SiteHeader({ config = defaultConfig, currentPath }: { config?: SiteConfig; currentPath?: string }) {
  const pathname = usePathname() || currentPath || "/";
  const logo = config.brandLogo ? (
    <img src={config.brandLogo} alt={config.brandName} className="brand-logo" width={28} height={28} />
  ) : null;
  const items = config.nav.length ? config.nav : NAV;
  const links = items.map((item) => <ChromeLink key={item.href} {...item} path={pathname} />);
  return (
    <>
      <Header
        brand={
          <a href="/" className="brand" aria-current={current(pathname, "/") ? "page" : undefined}>
            {logo}
            <span className="brand-wordmark">{config.brandName}</span>
          </a>
        }
        links={links}
        menuLabel="Menu"
      />
      <SiteEvents />
    </>
  );
}

export function SiteFooter({ config = defaultConfig }: { config?: SiteConfig }) {
  const groups = config.footerGroups ?? [];
  return (
    <Footer smallprint={config.footerNote}>
      {groups.map((group) => (
        <nav key={group.title} aria-label={group.title}>
          <h2>{group.title}</h2>
          <ul>
            {group.links.map((link) => (
              <li key={link.href}>
                <a href={link.href}>{link.label}</a>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </Footer>
  );
}
