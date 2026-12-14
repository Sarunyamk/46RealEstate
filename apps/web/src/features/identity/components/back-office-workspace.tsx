import Link from "next/link";
import type { ReactNode } from "react";
import { backOfficeLocale } from "@/i18n/locales";
import { backOfficeMessages } from "@/i18n/messages/back-office/th";
import { siteName } from "@/site";
import { propertyCatalogPath } from "@/features/property-catalog/property-catalog-routes";
import { propertyCatalogMessages } from "@/i18n/messages/back-office/property-catalog.th";
import { projectMessages } from "@/i18n/messages/back-office/project.th";
import { projectsPath } from "@/features/property-catalog/project-routes";
import { buildingMessages } from "@/i18n/messages/back-office/building.th";
import { buildingsPath } from "@/features/property-catalog/building-routes";
import { propertyTypesPath } from "@/features/property-schema/property-type-routes";
import { attributeDefinitionsPath } from "@/features/property-schema/attribute-definition-routes";
import { propertySchemaMessages } from "@/i18n/messages/back-office/property-schema.th";
import { attributeDefinitionMessages } from "@/i18n/messages/back-office/attribute-definition.th";
import { accountListPath, auditEventsPath, backOfficePath } from "../back-office-routes";
import { SignOutButton } from "./sign-out-button";

export function BackOfficeWorkspace({
  children,
  active,
  showSignOut = true,
}: {
  children: ReactNode;
  active:
    | "overview"
    | "users"
    | "audit"
    | "propertyTypes"
    | "attributes"
    | "properties"
    | "projects"
    | "buildings";
  showSignOut?: boolean;
}) {
  const { backOffice, accounts, audit } = backOfficeMessages;
  const menu = {
    overview: { label: backOffice.overview, href: backOfficePath },
    users: { label: accounts.heading, href: accountListPath() },
    audit: { label: audit.heading, href: auditEventsPath },
    properties: { label: propertyCatalogMessages.heading, href: propertyCatalogPath },
    projects: { label: projectMessages.heading, href: projectsPath },
    buildings: { label: buildingMessages.heading, href: buildingsPath },
    propertyTypes: { label: propertySchemaMessages.heading, href: propertyTypesPath },
    attributes: { label: attributeDefinitionMessages.heading, href: attributeDefinitionsPath },
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[16rem_minmax(0,1fr)]">
      <aside className="bg-sidebar px-4 py-4 text-sidebar-foreground lg:sticky lg:top-0 lg:h-dvh lg:px-5 lg:py-7">
        <Link
          className="flex min-h-11 items-center gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-sidebar-indicator"
          href={backOfficePath}
        >
          <span
            aria-hidden="true"
            className="grid size-11 place-items-center rounded-full border border-sidebar-indicator font-serif text-lg text-sidebar-indicator lg:size-12"
          >
            46
          </span>
          <span className="grid">
            <span className="text-sm font-semibold tracking-wider uppercase">{siteName}</span>
            <span className="text-sm opacity-80">{backOffice.name}</span>
          </span>
        </Link>
        <nav
          aria-label={backOffice.navigation}
          className="mt-4 flex flex-wrap gap-2 lg:mt-8 lg:grid"
        >
          {Object.entries(menu).map(([key, { label, href }]) => (
            <Link
              aria-current={active === key ? "page" : undefined}
              className="flex min-h-11 items-center rounded-lg border-s-3 border-transparent px-4 text-sm font-medium hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-sidebar-indicator aria-[current=page]:border-sidebar-indicator aria-[current=page]:bg-sidebar-accent"
              href={href}
              key={key}
              prefetch={false}
            >
              {label}
            </Link>
          ))}
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 border-b border-border bg-card px-4 py-2.5 sm:px-8 lg:min-h-18 lg:px-10">
          <p className="font-semibold">
            {backOffice.name} <span className="px-1 text-muted-foreground">/</span>{" "}
            {menu[active].label}
          </p>
          <div className="flex flex-wrap items-center gap-x-3">
            <Link
              className="inline-flex min-h-11 items-center text-sm underline underline-offset-4"
              href={`/${backOfficeLocale}`}
            >
              {backOffice.publicSite}
            </Link>
            {showSignOut && <SignOutButton labels={backOffice} />}
          </div>
        </header>
        <main className="mx-auto min-w-0 max-w-7xl px-4 py-6 sm:px-8 sm:py-9 lg:px-10">
          {children}
        </main>
      </div>
    </div>
  );
}
