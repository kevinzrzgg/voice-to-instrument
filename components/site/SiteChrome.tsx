"use client";

import { AccountArea } from "@/components/AccountArea";
import { Footer, Header } from "@/components/Layout";
import { siteConfig } from "@/lib/site-config";

const NAV = [
  { label: "Hum to Piano", href: "/hum-to-piano/" },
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

export function SiteHeader({ currentPath }: { currentPath: string }) {
  const logo = siteConfig.brandLogo ? (
    <img src={siteConfig.brandLogo} alt={siteConfig.brandName} className="brand-logo" width={28} height={28} />
  ) : null;
  const links = NAV.map((item) => <ChromeLink key={item.href} {...item} path={currentPath} />);
  return (
    <Header
      brand={
        <a href="/" className="brand" aria-current={current(currentPath, "/") ? "page" : undefined}>
          {logo}
          <span className="brand-wordmark">{siteConfig.brandName}</span>
        </a>
      }
      links={links}
      actions={<AccountArea layout="menu" labels={{ account: "Account", plan: (name) => `Plan: ${name}`, signIn: "Sign in", signOut: "Sign out", comingSoon: "Sign-in coming soon", manage: "Manage subscription", upgrade: "Upgrade" }} />}
      menuLabel="Menu"
    />
  );
}

export function SiteFooter() {
  const groups = siteConfig.footerGroups ?? [];
  return (
    <Footer smallprint={siteConfig.footerNote}>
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
