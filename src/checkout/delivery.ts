export const DEFAULT_PINCODE = "453771";
export const SERVICEABLE_PINCODES = ["453771", "452010"] as const;
export const DEFAULT_CITY = "Indore";

export interface DeliveryDetails {
  fullName: string;
  mobile: string;
  house: string;
  area: string;
  pincode: string;
  note: string;
  lat: number | null;
  lng: number | null;
  mapsUrl: string | null;
}

export type DeliveryErrors = Partial<
  Pick<DeliveryDetails, "fullName" | "mobile" | "house" | "area" | "pincode">
>;

export const emptyDelivery: DeliveryDetails = {
  fullName: "",
  mobile: "",
  house: "",
  area: "",
  pincode: DEFAULT_PINCODE,
  note: "",
  lat: null,
  lng: null,
  mapsUrl: null,
};

export function isServiceable(pincode: string): boolean {
  const clean = pincode.trim();
  return SERVICEABLE_PINCODES.includes(
    clean as (typeof SERVICEABLE_PINCODES)[number],
  );
}

export function validateDelivery(form: DeliveryDetails): DeliveryErrors {
  const errors: DeliveryErrors = {};

  if (form.fullName.trim().length < 2) {
    errors.fullName = "Please enter your full name";
  }

  const digits = form.mobile.replace(/\D/g, "");
  if (digits.length < 10) {
    errors.mobile = "Please enter a valid 10-digit mobile number";
  }

  if (!form.house.trim()) {
    errors.house = "Please enter your house / flat number";
  }

  if (!form.area.trim()) {
    errors.area = "Please enter your colony / area / landmark";
  }

  if (!/^\d{6}$/.test(form.pincode.trim())) {
    errors.pincode = "Please enter a valid 6-digit pincode";
  }

  return errors;
}

export async function reverseGeocode(
  lat: number,
  lng: number,
): Promise<{ area: string; pincode: string }> {
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error("Reverse geocode failed");

  const data = (await res.json()) as {
    address?: {
      suburb?: string;
      neighbourhood?: string;
      road?: string;
      city_district?: string;
      postcode?: string;
    };
  };

  const addr = data.address ?? {};
  const area = [addr.neighbourhood, addr.suburb, addr.road, addr.city_district]
    .filter(Boolean)
    .slice(0, 2)
    .join(", ");

  const rawPin = (addr.postcode ?? "").replace(/\D/g, "");
  const pincode = rawPin.length === 6 ? rawPin : "";

  return { area, pincode };
}

export function toDeliveryPayload(form: DeliveryDetails) {
  return {
    fullName: form.fullName.trim(),
    mobile: form.mobile.trim(),
    house: form.house.trim(),
    area: form.area.trim(),
    pincode: form.pincode.trim(),
    city: DEFAULT_CITY,
    note: form.note.trim(),
    lat: form.lat,
    lng: form.lng,
    mapsUrl: form.mapsUrl,
  };
}

export function appendMapsLink(message: string, mapsUrl: string | null): string {
  if (!mapsUrl) return message;
  return `${message}\n*Location:* ${mapsUrl}`;
}