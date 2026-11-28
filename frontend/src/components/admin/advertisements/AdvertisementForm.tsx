"use client";

import { ChangeEvent, FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createAdvertisement } from "@/services/advertisementService";

type FormState = {
  title: string;
  sponsor: string;
  url: string;
  startDate: string;
  endDate: string;
  status: "Active" | "Inactive";
  displayType: "inline" | "fixed" | "popup";
  placement: "top" | "bottom" | "left" | "right";
  width: number;
  height: number;
  delaySeconds: number;
  displayDurationSeconds: number;
  frequency: "always" | "session" | "daily";
  dismissible: boolean;
};

const initialForm: FormState = {
  title: "",
  sponsor: "",
  url: "",
  startDate: "",
  endDate: "",
  status: "Active",
  displayType: "inline",
  placement: "top",
  width: 960,
  height: 180,
  delaySeconds: 0,
  displayDurationSeconds: 0,
  frequency: "always",
  dismissible: true,
};

const fieldClass =
  "mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

export default function AdvertisementForm() {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(initialForm);
  const [banner, setBanner] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = event.target;

    if (name === "displayType") {
      const displayType = value as FormState["displayType"];
      setForm((current) => ({
        ...current,
        displayType,
        placement: displayType === "fixed" ? "left" : "top",
      }));
      return;
    }

    if (name === "dismissible") {
      setForm((current) => ({
        ...current,
        dismissible: (event.target as HTMLInputElement).checked,
      }));
      return;
    }

    if (name === "width" || name === "height" || name === "delaySeconds" || name === "displayDurationSeconds") {
      setForm((current) => ({ ...current, [name]: Number(value) }));
      return;
    }

    setForm((current) => ({ ...current, [name]: value }) as FormState);
  };

  const handleImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setBanner(file);
    setPreview(URL.createObjectURL(file));
  };

  const saveAdvertisement = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (!banner) {
      setError("Please choose an advertisement image.");
      return;
    }

    if (new Date(form.endDate) < new Date(form.startDate)) {
      setError("The end date must be on or after the start date.");
      return;
    }

    setSaving(true);
    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        formData.append(key, String(value));
      });
      formData.append("banner", banner);

      await createAdvertisement(formData);
      router.push("/admin/advertisements");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Failed to create this advertisement."
      );
    } finally {
      setSaving(false);
    }
  };

  const placementOptions =
    form.displayType === "inline"
      ? [{ value: "top", label: "Before page content" }, { value: "bottom", label: "After page content" }]
      : [{ value: "left", label: "Left side" }, { value: "right", label: "Right side" }, { value: "bottom", label: "Bottom of screen" }];

  return (
    <form
      onSubmit={saveAdvertisement}
      className="mx-auto max-w-4xl space-y-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-7"
    >
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Add advertisement</h1>
        <p className="mt-1 text-sm text-slate-600">
          Create a campaign and control exactly how it appears on the public website.
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-700">
          Advertisement title
          <input required name="title" value={form.title} onChange={handleChange} className={fieldClass} placeholder="Campaign title" />
        </label>
        <label className="block text-sm font-medium text-slate-700">
          Sponsor name
          <input required name="sponsor" value={form.sponsor} onChange={handleChange} className={fieldClass} placeholder="Sponsor or organization" />
        </label>
        <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
          Destination URL (optional)
          <input type="url" name="url" value={form.url} onChange={handleChange} className={fieldClass} placeholder="https://example.com" />
        </label>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">
          Advertisement image
          <input
            required
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImage}
            className="mt-2 block w-full rounded-lg border border-slate-300 p-3 text-sm"
          />
        </label>
        {preview && (
          <div className="mt-4 flex min-h-32 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Advertisement preview" className="max-h-48 max-w-full object-contain" />
          </div>
        )}
        <p className="mt-2 text-xs text-slate-500">
          JPG, PNG or WebP, up to 10 MB. The image is contained within the dimensions below and will not be stretched or cropped.
        </p>
      </div>

      <section className="space-y-4 rounded-xl border border-slate-200 p-4 sm:p-5">
        <div>
          <h2 className="font-semibold text-slate-900">Display behaviour</h2>
          <p className="mt-1 text-sm text-slate-500">
            Static ads stay in the page flow. Fixed ads use a reserved edge area. Popups are small, non-modal cards with a close control.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">
            Advertisement type
            <select name="displayType" value={form.displayType} onChange={handleChange} className={fieldClass}>
              <option value="inline">Static — moves with page scrolling</option>
              <option value="fixed">Fixed — left, right or bottom</option>
              <option value="popup">Popup — dismissible card</option>
            </select>
          </label>

          {form.displayType !== "popup" && (
            <label className="block text-sm font-medium text-slate-700">
              Placement
              <select name="placement" value={form.placement} onChange={handleChange} className={fieldClass}>
                {placementOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
          )}

          <label className="block text-sm font-medium text-slate-700">
            Width (px)
            <input required type="number" min="80" max="1800" name="width" value={form.width} onChange={handleChange} className={fieldClass} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Height (px)
            <input required type="number" min="48" max="900" name="height" value={form.height} onChange={handleChange} className={fieldClass} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Show after (seconds)
            <input required type="number" min="0" max="3600" name="delaySeconds" value={form.delaySeconds} onChange={handleChange} className={fieldClass} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Visible for (seconds)
            <input required type="number" min="0" max="86400" name="displayDurationSeconds" value={form.displayDurationSeconds} onChange={handleChange} className={fieldClass} />
            <span className="mt-1 block text-xs font-normal text-slate-500">0 means no automatic timeout; the campaign still ends on its end date.</span>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Show frequency after dismissal
            <select name="frequency" value={form.frequency} onChange={handleChange} className={fieldClass}>
              <option value="always">Every page visit</option>
              <option value="session">Once per browser session</option>
              <option value="daily">Once per day</option>
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700">
            Campaign status
            <select name="status" value={form.status} onChange={handleChange} className={fieldClass}>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </label>
        </div>

        <label className="flex items-start gap-3 text-sm text-slate-700">
          <input type="checkbox" name="dismissible" checked={form.dismissible} onChange={handleChange} className="mt-0.5 h-4 w-4 rounded border-slate-300" />
          <span>
            Show a close (×) control
            <span className="mt-0.5 block text-xs text-slate-500">Recommended for fixed and popup advertisements. Visitors can close the ad without navigating away.</span>
          </span>
        </label>
      </section>

      <section className="space-y-4 rounded-xl border border-slate-200 p-4 sm:p-5">
        <h2 className="font-semibold text-slate-900">Campaign dates</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">
            Start date
            <input required type="date" name="startDate" value={form.startDate} onChange={handleChange} className={fieldClass} />
          </label>
          <label className="block text-sm font-medium text-slate-700">
            End date
            <input required type="date" name="endDate" value={form.endDate} onChange={handleChange} className={fieldClass} />
          </label>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <button disabled={saving} className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60">
          {saving ? "Saving…" : "Save advertisement"}
        </button>
        <button type="button" onClick={() => router.back()} className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-700">
          Cancel
        </button>
      </div>
    </form>
  );
}
