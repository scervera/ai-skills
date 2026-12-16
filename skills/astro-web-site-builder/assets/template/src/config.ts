// What pages import. The name, domain and contact address come from site.config.json, which
// the Worker and the checks read too.
import site from "../site.config.json";

export const SITE_NAME = site.name;
export const SITE_DESCRIPTION = site.description;
export const CONTACT_EMAIL = site.contactEmail;

export interface NavLink {
  href: string;
  label: string;
}

/** The header menu. The footer repeats it. */
export const NAV: NavLink[] = [];

/** Extra links that only the footer shows. */
export const FOOTER_LINKS: NavLink[] = [{ href: "/legal/privacy", label: "Privacy" }];
