import {
  apiFetch,
  authenticatedApiFetch,
  responseJson,
} from "@/services/api";

export type AdvertisementDisplayType = "inline" | "fixed" | "popup";
export type AdvertisementPlacement = "top" | "bottom" | "left" | "right";
export type AdvertisementFrequency = "always" | "session" | "daily";

export type Advertisement = {
  _id: string;
  title: string;
  sponsor: string;
  banner: string;
  url: string;
  startDate: string;
  endDate: string;
  status: "Active" | "Inactive";
  // Optional for compatibility with advertisements created before these
  // display controls were introduced.
  displayType?: AdvertisementDisplayType;
  placement?: AdvertisementPlacement;
  width?: number;
  height?: number;
  delaySeconds?: number;
  displayDurationSeconds?: number;
  frequency?: AdvertisementFrequency;
  dismissible?: boolean;
};

type AdvertisementMutationResponse = {
  success: boolean;
  message?: string;
  data?: Advertisement;
};

export const getAdvertisements = async (
  publicOnly = false
): Promise<Advertisement[]> => {
  const response = await apiFetch(
    publicOnly ? "/advertisements?public=true" : "/advertisements"
  );

  const payload = await responseJson<{
    data?: Advertisement[];
  }>(response);

  return payload.data || [];
};

export const getPublicAdvertisements = (): Promise<Advertisement[]> =>
  getAdvertisements(true);

export const getAdvertisement = async (id: string): Promise<Advertisement> => {
  const response = await authenticatedApiFetch("/advertisements/" + id);
  const payload = await responseJson<{ data: Advertisement }>(response);
  return payload.data;
};

export const createAdvertisement = async (formData: FormData) =>
  responseJson<AdvertisementMutationResponse>(
    await authenticatedApiFetch("/advertisements", {
      method: "POST",
      body: formData,
    })
  );

export const updateAdvertisement = async (id: string, formData: FormData) =>
  responseJson<AdvertisementMutationResponse>(
    await authenticatedApiFetch("/advertisements/" + id, {
      method: "PUT",
      body: formData,
    })
  );

export const deleteAdvertisement = async (id: string) =>
  responseJson(
    await authenticatedApiFetch("/advertisements/" + id, {
      method: "DELETE",
    })
  );
