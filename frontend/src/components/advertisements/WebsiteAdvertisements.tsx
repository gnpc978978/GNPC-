"use client";

import { SyntheticEvent, useEffect, useState } from "react";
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
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);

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

  let maxWidth = configuredWidth;
  let maxHeight = configuredHeight;

  if (mode === "left" || mode === "right") {
    maxWidth = Math.min(configuredWidth, 220);
    maxHeight = Math.min(configuredHeight, 320);
  } else if (mode === "fixed-bottom") {
    maxWidth = Math.min(configuredWidth, 1600);
    maxHeight = Math.min(configuredHeight, 180);
  } else if (mode === "popup") {
    maxWidth = Math.min(configuredWidth, 420);
    maxHeight = Math.min(configuredHeight, 240);
  } else {
    maxWidth = Math.min(configuredWidth, 1600);
    maxHeight = Math.min(configuredHeight, 480);
  }

  // Treat CMS dimensions as the maximum bounding box, not as a forced aspect
  // ratio. This makes the full uploaded poster occupy the slot without
  // stretching it or leaving artificial white letterboxing around it.
  const scale = naturalSize
    ? Math.min(maxWidth / naturalSize.width, maxHeight / naturalSize.height)
    : 1;
  const renderedWidth = naturalSize ? naturalSize.width * scale : maxWidth;
  const renderedHeight = naturalSize ? naturalSize.height * scale : maxHeight;

  const frameStyle = {
    width: renderedWidth + "px",
    height: naturalSize ? renderedHeight + "px" : "auto",
    maxWidth: "calc(100vw - 24px)",
  };

  const destination =
    advertisement.url && /^https?:\/\//i.test(advertisement.url.trim())
      ? advertisement.url.trim()
      : "";

  const handleImageLoad = (event: SyntheticEvent<HTMLImageElement>) => {
    const image = event.currentTarget;
    if (image.naturalWidth > 0 && image.naturalHeight > 0) {
      setNaturalSize({ width: image.naturalWidth, height: image.naturalHeight });
    }
  };

  // eslint-disable-next-line @next/next/no-img-element
  const image = (
    <img
      src={advertisement.banner}
      alt={advertisement.title || "Advertisement"}
      draggable={false}
      onLoad={handleImageLoad}
      onError={() => setImageFailed(true)}
      style={
        naturalSize
          ? { width: "100%", height: "100%", objectFit: "fill" }
          : { width: "100%", height: "auto", maxHeight: maxHeight + "px", objectFit: "contain" }
      }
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
