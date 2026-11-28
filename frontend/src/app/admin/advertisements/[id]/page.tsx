"use client";

import Image from "next/image";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Advertisement,
  AdvertisementDisplayType,
  AdvertisementFrequency,
  AdvertisementPlacement,
  getAdvertisement,
  updateAdvertisement,
} from "@/services/advertisementService";

type FormState = {
  title: string;
  sponsor: string;
  url: string;
  startDate: string;
  endDate: string;
  status: "Active" | "Inactive";
  displayType: AdvertisementDisplayType;
  placement: AdvertisementPlacement;
  width: number;
  height: number;
  delaySeconds: number;
  displayDurationSeconds: number;
  frequency: AdvertisementFrequency;
  dismissible: boolean;
};

const fieldClass =
  "mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

const dateInputValue = (value?: string) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

const formFromAdvertisement = (advertisement: Advertisement): FormState => ({
  title: advertisement.title || "",
  sponsor: advertisement.sponsor || "",
  url: advertisement.url || "",
  startDate: dateInputValue(advertisement.startDate),
  endDate: dateInputValue(advertisement.endDate),
  status: advertisement.status || "Active",
  displayType: advertisement.displayType || "inline",
  placement: advertisement.placement || "top",
  width: advertisement.width || 960,
  height: advertisement.height || 180,
  delaySeconds: advertisement.delaySeconds ?? 0,
  displayDurationSeconds: advertisement.displayDurationSeconds ?? 0,
  frequency: advertisement.frequency || "always",
  dismissible: advertisement.dismissible !== false,
});

export default function EditAdvertisementPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [form, setForm] = useState<FormState | null>(null);
  const [preview, setPreview] = useState("");
  const [banner, setBanner] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const advertisement = await getAdvertisement(params.id);
        if (!active) return;
        setForm(formFromAdvertisement(advertisement));
        setPreview(advertisement.banner || "");
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Unable to load this advertisement."
          );
        }
      }
    };

    void load();
    return () => { active = false; };
  }, [params.id]);

  const handleChange = (
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    if (!form) return;

    const { name, value } = event.target;

    if (name === "displayType") {
      const displayType = value as AdvertisementDisplayType;
      setForm({
        ...form,
        displayType,
        placement: displayType === "fixed" ? "left" : "top",
      });
      return;
    }

    if (name === "dismissible") {
      setForm({
        ...form,
        dismissible: (event.target as HTMLInputElement).checked,
      });
      return;
    }

    if (name === "width" || name === "height" || name === "delaySeconds" || name === "displayDurationSeconds") {
      setForm({ ...form, [name]: Number(value) });
      return;
    }

    setForm({ ...form, [name]: value } as FormState);
  };

  const handleImage = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setBanner(file);
    setPreview(URL.createObjectURL(file));
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form) return;
    setError("");

    if (new Date(form.endDate) < new Date(form.startDate)) {
      setError("The end date must be on or after the start date.");
      return;
    }

    setSaving(true);
    try {
      const body = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        body.append(key, String(value));
      });
      if (banner) body.append("banner", banner);

      await updateAdvertisement(params.id, body);
      router.replace("/admin/advertisements");
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Unable to save this advertisement."
      );
    } finally {
      setSaving(false);
    }
  };

  if (!form) {
    return <div className="p-6 text-sm text-slate-600">{error || "Loading advertisement…"}</div>;
  }

  const placementOptions =
    form.displayType === "inline"
      ? [{ value: "top", label: "Before page content" }, { value: "bottom", label: "After page content" }]
      : [{ value: "left", label: "Left side" }, { value: "right", label: "Right side" }, { value: "bottom", label: "Bottom of screen" }];

  return (
    <form onSubmit={save} className="mx-auto max-w-4xl space-y-6 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-7">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Edit advertisement</h1>
        <p className="mt-1 text-sm text-slate-600">Update the campaign, display position, dimensions and timing.</p>
      </div>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-700">Advertisement title<input required name="title" value={form.title} onChange={handleChange} className={fieldClass} /></label>
        <label className="block text-sm font-medium text-slate-700">Sponsor name<input required name="sponsor" value={form.sponsor} onChange={handleChange} className={fieldClass} /></label>
        <label className="block text-sm font-medium text-slate-700 sm:col-span-2">Destination URL (optional)<input type="url" name="url" value={form.url} onChange={handleChange} className={fieldClass} placeholder="https://example.com" /></label>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700">Replace banner image<input accept="image/jpeg,image/png,image/webp" type="file" onChange={handleImage} className="mt-2 block w-full rounded-lg border border-slate-300 p-3 text-sm" /></label>
        {preview && <div className="relative mt-4 flex h-48 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-3"><Image src={preview} alt="Advertisement preview" width={1000} height={500} unoptimized className="max-h-full w-auto max-w-full object-contain" /></div>}
      </div>

      <section className="space-y-4 rounded-xl border border-slate-200 p-4 sm:p-5">
        <div>
          <h2 className="font-semibold text-slate-900">Display behaviour</h2>
          <p className="mt-1 text-sm text-slate-500">Static ads stay in page flow. Fixed ads use reserved edge space. Popups are non-modal and closable.</p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">Advertisement type<select name="displayType" value={form.displayType} onChange={handleChange} className={fieldClass}><option value="inline">Static — moves with page scrolling</option><option value="fixed">Fixed — left, right or bottom</option><option value="popup">Popup — dismissible card</option></select></label>
          {form.displayType !== "popup" && <label className="block text-sm font-medium text-slate-700">Placement<select name="placement" value={form.placement} onChange={handleChange} className={fieldClass}>{placementOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>}
          <label className="block text-sm font-medium text-slate-700">Width (px)<input required type="number" min="80" max="1800" name="width" value={form.width} onChange={handleChange} className={fieldClass} /></label>
          <label className="block text-sm font-medium text-slate-700">Height (px)<input required type="number" min="48" max="900" name="height" value={form.height} onChange={handleChange} className={fieldClass} /></label>
          <label className="block text-sm font-medium text-slate-700">Show after (seconds)<input required type="number" min="0" max="3600" name="delaySeconds" value={form.delaySeconds} onChange={handleChange} className={fieldClass} /></label>
          <label className="block text-sm font-medium text-slate-700">Visible for (seconds)<input required type="number" min="0" max="86400" name="displayDurationSeconds" value={form.displayDurationSeconds} onChange={handleChange} className={fieldClass} /><span className="mt-1 block text-xs font-normal text-slate-500">0 means no automatic timeout.</span></label>
          <label className="block text-sm font-medium text-slate-700">Show frequency after dismissal<select name="frequency" value={form.frequency} onChange={handleChange} className={fieldClass}><option value="always">Every page visit</option><option value="session">Once per browser session</option><option value="daily">Once per day</option></select></label>
          <label className="block text-sm font-medium text-slate-700">Campaign status<select name="status" value={form.status} onChange={handleChange} className={fieldClass}><option value="Active">Active</option><option value="Inactive">Inactive</option></select></label>
        </div>
        <label className="flex items-start gap-3 text-sm text-slate-700"><input type="checkbox" name="dismissible" checked={form.dismissible} onChange={handleChange} className="mt-0.5 h-4 w-4 rounded border-slate-300" /><span>Show a close (×) control<span className="mt-0.5 block text-xs text-slate-500">Visitors can dismiss the advertisement without leaving the page.</span></span></label>
      </section>

      <section className="space-y-4 rounded-xl border border-slate-200 p-4 sm:p-5">
        <h2 className="font-semibold text-slate-900">Campaign dates</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">Start date<input required type="date" name="startDate" value={form.startDate} onChange={handleChange} className={fieldClass} /></label>
          <label className="block text-sm font-medium text-slate-700">End date<input required type="date" name="endDate" value={form.endDate} onChange={handleChange} className={fieldClass} /></label>
        </div>
      </section>

      <div className="flex gap-3">
        <button disabled={saving} className="rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white disabled:opacity-60">{saving ? "Saving…" : "Save changes"}</button>
        <button type="button" onClick={() => router.back()} className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-700">Cancel</button>
      </div>
    </form>
  );
}
