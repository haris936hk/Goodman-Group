import Image from "next/image";
import Link from "next/link";

import { BlogFooterLink } from "@/components/blog-footer-link";
import { companies } from "@/data/companies";
import { goodmanGroup } from "@/data/goodman-group";
import { goodmanLaboratoriesProfile } from "@/data/goodman-laboratories";

const footerLinks = [
  ["About the Group", "/#about"],
  ["Our Presence", "/#presence"],
  ["Blog", "/blog"],
] as const;

export function SiteFooter({ currentCompanySlug }: { currentCompanySlug?: string } = {}) {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <Image
            src="/assets/logos/GG-white.png"
            alt="Goodman Group"
            width={280}
            height={119}
            sizes="(max-width: 640px) 150px, 200px"
          />
          <p>
            {goodmanGroup.description}
          </p>
        </div>
        <nav aria-label="Footer navigation">
          <h2 className="footer-section-label">Explore the Group</h2>
          <div className="footer-nav">
            {footerLinks.map(([label, href]) => (
              href === "/blog" ? (
                <BlogFooterLink key={label} />
              ) : (
                <Link key={label} href={href} prefetch={false}>
                  {label}
                </Link>
              )
            ))}
            {companies.map((company) => (
              <Link
                key={company.slug}
                href={`/companies/${company.slug}`}
                prefetch={false}
                aria-current={company.slug === currentCompanySlug ? "page" : undefined}
              >
                {company.displayName}
              </Link>
            ))}
          </div>
        </nav>
        <div className="footer-action">
          <h2 className="footer-section-label">Get in touch</h2>
          <p className="footer-action-heading">
            Inquiries, partnerships, and career opportunities.
          </p>
          <a
            href={`mailto:${goodmanGroup.contacts.email}?subject=${encodeURIComponent("Goodman Group General Inquiry")}`}
            className="footer-email-link"
          >
            {goodmanGroup.contacts.email}
          </a>
          <address className="footer-address">
            <span className="footer-address-label">US contact address:</span>
            <span>{goodmanGroup.contacts.usContactAddress}</span>
            <a
              className="footer-map-link"
              href="https://maps.app.goo.gl/bcR9n6BEF7GsEq5V6"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View on Google Maps: US contact address (opens in a new tab)"
            >
              View on Google Maps <span aria-hidden="true">↗</span>
            </a>
          </address>
          <address className="footer-address">
            <span className="footer-address-label">Pakistan office:</span>
            <span>{goodmanLaboratoriesProfile.contactAndLocations.headOffice}</span>
            <a
              className="footer-map-link"
              href="https://maps.app.goo.gl/ziGKsNTZPDgn5NL27"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View on Google Maps: Pakistan office (opens in a new tab)"
            >
              View on Google Maps <span aria-hidden="true">↗</span>
            </a>
          </address>
          <address className="footer-address">
            <span className="footer-address-label">Pakistan factory:</span>
            <span>{goodmanLaboratoriesProfile.contactAndLocations.factory}</span>
            <a
              className="footer-map-link"
              href="https://maps.app.goo.gl/JGmf7zXhDnuS7L3Y7"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View on Google Maps: Pakistan factory (opens in a new tab)"
            >
              View on Google Maps <span aria-hidden="true">↗</span>
            </a>
          </address>
        </div>
      </div>
      <div className="footer-meta">
        <p>Goodman Group</p>
        <Link href="#top" prefetch={false}>Back to top ↑</Link>
      </div>
    </footer>
  );
}
