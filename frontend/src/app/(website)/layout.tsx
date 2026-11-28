"use client";

import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { usePathname } from "next/navigation";

import TopBar from "@/components/layout/TopBar";
import Navbar from "@/components/layout/Navbar";
import Footer from "@/components/layout/Footer";
import FloatingContactButton from "@/components/layout/FloatingContactButton";
import AnalyticsTracker from "@/components/analytics/AnalyticsTracker";
import WebsiteAdvertisements from "@/components/advertisements/WebsiteAdvertisements";
import { getPublicAdvertisements } from "@/services/advertisementService";
import type { Advertisement } from "@/services/advertisementService";
import { WebsiteThemeProvider } from "@/context/WebsiteThemeContext";

import "./advertisements.css";

interface WebsiteLayoutProps {
  children: React.ReactNode;
}

const displayTypeOf = (advertisement: Advertisement) =>
  advertisement.displayType || "inline";

const placementOf = (advertisement: Advertisement) =>
  advertisement.placement || "top";

export default function WebsiteLayout({
  children,
}: WebsiteLayoutProps) {
  const pathname = usePathname();
  const [advertisements, setAdvertisements] = useState<Advertisement[]>([]);

  useEffect(() => {
    let active = true;

    getPublicAdvertisements()
      .then((records) => {
        if (active) setAdvertisements(records);
      })
      .catch(() => {
        // Advertising is optional content. An API/network failure must never
        // interrupt page rendering or navigation on the public website.
        if (active) setAdvertisements([]);
      });

    return () => {
      active = false;
    };
  }, []);

  const isContactPage =
    pathname === "/contact" ||
    pathname.startsWith("/contact/");

  const leftAd = advertisements.find(
    (item) => displayTypeOf(item) === "fixed" && placementOf(item) === "left"
  );
  const rightAd = advertisements.find(
    (item) => displayTypeOf(item) === "fixed" && placementOf(item) === "right"
  );
  const bottomAd = advertisements.find(
    (item) => displayTypeOf(item) === "fixed" && placementOf(item) === "bottom"
  );
  const popupAd = advertisements.find(
    (item) => displayTypeOf(item) === "popup"
  );

  const leftSpace = leftAd
    ? Math.min(220, Math.max(80, Number(leftAd.width || 160))) + 22
    : 0;
  const rightSpace = rightAd
    ? Math.min(220, Math.max(80, Number(rightAd.width || 160))) + 22
    : 0;
  const bottomHeight = bottomAd
    ? Math.min(180, Math.max(48, Number(bottomAd.height || 120)))
    : 0;
  const popupHeight = popupAd
    ? Math.min(240, Math.max(48, Number(popupAd.height || 160)))
    : 0;
  const bottomSpace =
    bottomHeight +
    (popupHeight ? popupHeight + 16 : 0) +
    (bottomHeight || popupHeight ? 24 : 0);
  const popupOffset = bottomHeight ? bottomHeight + 24 : 16;

  const adStyle = {
    "--gnpc-ad-left-space": leftSpace + "px",
    "--gnpc-ad-right-space": rightSpace + "px",
    "--gnpc-ad-bottom-space": bottomSpace + "px",
    "--gnpc-ad-popup-offset": popupOffset + "px",
  } as CSSProperties;

  const shellClass = [
    "min-h-screen",
    "gnpc-website-shell",
    leftAd ? "gnpc-ad-reserve-left" : "",
    rightAd ? "gnpc-ad-reserve-right" : "",
    bottomSpace ? "gnpc-ad-reserve-bottom" : "",
  ].filter(Boolean).join(" ");

  return (
    <WebsiteThemeProvider>
      <div className={shellClass} style={adStyle}>
        <AnalyticsTracker />

        <header className="gnpc-site-header fixed inset-x-0 top-0 z-[200] w-full">
          <TopBar />
          <Navbar />
        </header>

        <div
          aria-hidden="true"
          className="h-[70px] sm:h-[118px] lg:h-[120px]"
        />

        {/* Viewport-fixed placements are rendered once for the whole public
            website. Inline placements remain in normal document flow. */}
        <WebsiteAdvertisements advertisements={advertisements} slot="fixed" />
        <WebsiteAdvertisements advertisements={advertisements} slot="inline-top" />

        <main>{children}</main>

        <WebsiteAdvertisements advertisements={advertisements} slot="inline-bottom" />

        <Footer />

        {!isContactPage && <FloatingContactButton />}
      </div>
    </WebsiteThemeProvider>
  );
}
