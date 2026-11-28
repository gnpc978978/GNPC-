"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FaEdit, FaTrash } from "react-icons/fa";
import {
  Advertisement,
  deleteAdvertisement,
  getAdvertisements,
  updateAdvertisement,
} from "@/services/advertisementService";

const displayTypeLabel = (advertisement: Advertisement) => {
  const type = advertisement.displayType || "inline";
  if (type === "fixed") return "Fixed · " + (advertisement.placement || "left");
  if (type === "popup") return "Popup";
  return "Static · " + (advertisement.placement || "top");
};

export default function AdvertisementTable() {
  const [advertisements, setAdvertisements] = useState<Advertisement[]>([]);
  const [error, setError] = useState("");

  const loadAdvertisements = async () => {
    try {
      setAdvertisements(await getAdvertisements());
      setError("");
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Unable to load advertisements.");
    }
  };

  useEffect(() => {
    void loadAdvertisements();
  }, []);

  const changeStatus = async (advertisement: Advertisement) => {
    try {
      const formData = new FormData();
      formData.append("status", advertisement.status === "Active" ? "Inactive" : "Active");
      await updateAdvertisement(advertisement._id, formData);
      await loadAdvertisements();
    } catch (updateError) {
      setError(updateError instanceof Error ? updateError.message : "Unable to change advertisement status.");
    }
  };

  const removeAdvertisement = async (id: string) => {
    if (!window.confirm("Delete this advertisement?")) return;
    try {
      await deleteAdvertisement(id);
      await loadAdvertisements();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : "Unable to delete this advertisement.");
    }
  };

  return (
    <div className="space-y-3">
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <div className="overflow-x-auto rounded-xl bg-white shadow ring-1 ring-slate-200">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-slate-100 text-slate-700">
            <tr>
              <th className="p-4 text-left font-semibold">Title / sponsor</th>
              <th className="p-4 text-left font-semibold">Display</th>
              <th className="p-4 text-left font-semibold">Dimensions</th>
              <th className="p-4 text-left font-semibold">Campaign dates</th>
              <th className="p-4 text-left font-semibold">Status</th>
              <th className="p-4 text-left font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {advertisements.length === 0 ? (
              <tr><td colSpan={6} className="p-8 text-center text-slate-500">No advertisements have been added yet.</td></tr>
            ) : advertisements.map((advertisement) => (
              <tr key={advertisement._id} className="border-t border-slate-200 text-slate-700">
                <td className="p-4">
                  <p className="font-semibold text-slate-900">{advertisement.title}</p>
                  <p className="mt-1 text-xs text-slate-500">{advertisement.sponsor}</p>
                </td>
                <td className="p-4">{displayTypeLabel(advertisement)}</td>
                <td className="p-4">{advertisement.width || 960} × {advertisement.height || 180}px</td>
                <td className="p-4 whitespace-nowrap">
                  {new Date(advertisement.startDate).toLocaleDateString()}
                  <span className="mx-1 text-slate-400">→</span>
                  {new Date(advertisement.endDate).toLocaleDateString()}
                </td>
                <td className="p-4">
                  <button
                    type="button"
                    onClick={() => void changeStatus(advertisement)}
                    className={advertisement.status === "Active" ? "rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700" : "rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600"}
                  >
                    {advertisement.status}
                  </button>
                </td>
                <td className="p-4">
                  <div className="flex items-center gap-4">
                    <Link href={"/admin/advertisements/" + advertisement._id} aria-label="Edit advertisement" className="text-blue-700 hover:text-blue-900"><FaEdit /></Link>
                    <button type="button" onClick={() => void removeAdvertisement(advertisement._id)} aria-label="Delete advertisement" className="text-red-600 hover:text-red-800"><FaTrash /></button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
