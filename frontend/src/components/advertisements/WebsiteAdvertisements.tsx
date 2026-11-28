"use client";

import { useEffect, useState } from "react";
import type { Advertisement } from "@/services/advertisementService";

type Slot = "inline-top" | "inline-bottom" | "fixed";
type AdMode = "inline" | "left" | "right" | "fixed-bottom" | "popup";

const displayTypeOf = (advertisement: Advertisement) =>
  advertisement.displayType || "inline";

const placementOf = (advertisement: Advertisement) =>
  advertisement.placement || "top";

const storageKey = (advertisement: Advertisement) =>
  "gnpc-ad-dismissed-" + advertisement._id;

const isSuppressed = (advertisement: Advertisement) => {
  const frequency = advertisement.frequency || "always";
  if (frequency === "always" || typeof window === "undefined") return false;

  try {
    if (frequency === "session") {
      return window.sessionStorage.getItem(storageKey(advertisement)) === "1";
    }

    return window.localStorage.getItem(storageKey(advertisement)) === new Date().toISOString().slice(0, 10);
  } catch {
    return false;
  }
};

const rememberDismissal = (advertisement: Advertisement) => {
  const frequency = advertisement.frequency || "always";
  if (frequency === "always") return;

  try {
    if (frequency === "session") {
      window.sessionStorage.setItem(storageKey(advertisement), "1");
    } else {
      window.localStorage.setItem(storageKey(advertisement), new Date().toISOString().slice(0, 10));
    }
  } catch {
    // Storage may be unavailable in private or restricted browsing modes.
  }
};

function AdvertisementUnit({
  advertisement,
  mode,
}: {
  advertisement: Advertisement;
  mode: AdMode;
}) {
  const [visible, setVisible] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  const delaySeconds = Math.min(3600, Math.max(0, Number(advertisement.delaySeconds || 0)));
  const durationSeconds = Math.min(86400, Math.max(0, Number(advertisement.displayDurationSeconds || 0)));
  const dismissible = advertisement.dismissible !== false;

  useEffect(() => {
    if (isSuppressed(advertisement)) return;

    const timer = window.setTimeout(() => setVisible(true), delaySeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [advertisement, delaySeconds]);

  useEffect(() => {
    if (!visible || durationSeconds <= 0) return;

    const timer = window.setTimeout(() => setVisible(false), durationSeconds * 1000);
    return () => window.clearTimeout(timer);
  }, [visible, durationSeconds]);

  const dismiss = () => {
    setVisible(false);
    rememberDismissal(advertisement);
  };

  if (!visible || imageFailed || !advertisement.banner) return null;

  const configuredWidth = Math.min(1800, Math.max(80, Number(advertisement.width || 960)));
  const configuredHeight = Math.min(900, Math.max(48, Number(advertisement.height || 180)));

  let frameWidth = configuredWidth;
  let frameHeight = configuredHeight;

  if (mode === "left" || mode === "right") {
    frameWidth = Math.min(configuredWidth, 220);
    frameHeight = Math.min(configuredHeight, 320);
  } else if (mode === "fixed-bottom") {
    frameHeight = Math.min(configuredHeight, 180);
  } else if (mode === "popup") {
    frameWidth = Math.min(configuredWidth, 420);
    frameHeight = Math.min(configuredHeight, 240);
  } else {
    frameWidth = Math.min(configuredWidth, 1600);
    frameHeight = Math.min(configuredHeight, 480);
  }

  const frameStyle = {
    width: frameWidth + "px",
    height: frameHeight + "px",
  };

  const destination =
    advertisement.url && /^https?:\/\//i.test(advertisement.url.trim())
      ? advertisement.url.trim()
      : "";

  // eslint-disable-next-line @next/next/no-img-element
  const image = (
    <img
      src={advertisement.banner}
      alt={advertisement.title || "Advertisement"}
      draggable={false}
      onError={() => setImageFailed(true)}
    />
  );

  const media = destination ? (
    <a href={destination} target="_blank" rel="noopener noreferrer sponsored" aria-label={"Visit " + advertisement.sponsor}>
      {image}
    </a>
  ) : image;

  const frame = (
    <div className="gnpc-ad-frame" style={frameStyle}>
      {media}
      {dismissible && (
        <button
          type="button"
          className="gnpc-ad-close"
          onClick={dismiss}
          aria-label="Close advertisement"
          title="Close advertisement"
        >
          ×
        </button>
      )}
    </div>
  );

  if (mode === "inline") {
    return (
      <section className="gnpc-ad-inline-slot" aria-label="Advertisement">
        {frame}
      </section>
    );
  }

  const modeClass =
    mode === "left"
      ? "gnpc-ad-fixed--left"
      : mode === "right"
        ? "gnpc-ad-fixed--right"
        : mode === "fixed-bottom"
          ? "gnpc-ad-fixed--bottom"
          : "gnpc-ad-fixed--popup";

  return (
    <aside className={"gnpc-ad-fixed " + modeClass} aria-label="Advertisement">
      {frame}
    </aside>
  );
}

export default function WebsiteAdvertisements({
  advertisements,
  slot,
}: {
  advertisements: Advertisement[];
  slot: Slot;
}) {
  if (slot === "inline-top" || slot === "inline-bottom") {
    const wantedPlacement = slot === "inline-top" ? "top" : "bottom";
    const advertisement = advertisements.find(
      (item) =>
        displayTypeOf(item) === "inline" &&
        placementOf(item) === wantedPlacement
    );

    return advertisement ? (
      <AdvertisementUnit advertisement={advertisement} mode="inline" />
    ) : null;
  }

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

  return (
    <>
      {leftAd && <AdvertisementUnit key={leftAd._id} advertisement={leftAd} mode="left" />}
      {rightAd && <AdvertisementUnit key={rightAd._id} advertisement={rightAd} mode="right" />}
      {bottomAd && <AdvertisementUnit key={bottomAd._id} advertisement={bottomAd} mode="fixed-bottom" />}
      {popupAd && <AdvertisementUnit key={popupAd._id} advertisement={popupAd} mode="popup" />}
    </>
  );
}
