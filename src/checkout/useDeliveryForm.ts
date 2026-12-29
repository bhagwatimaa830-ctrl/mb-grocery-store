import { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_PINCODE,
  DeliveryDetails,
  DeliveryErrors,
  emptyDelivery,
  isServiceable,
  reverseGeocode,
  validateDelivery,
} from "./delivery";

export type LocationStatus = "idle" | "locating" | "found" | "failed";

function omitError(prev: DeliveryErrors, key: keyof DeliveryErrors): DeliveryErrors {
  const next = { ...prev };
  delete next[key];
  return next;
}

export function useDeliveryForm(initial?: Partial<DeliveryDetails>) {
  const [form, setForm] = useState<DeliveryDetails>({
    ...emptyDelivery,
    ...initial,
  });
  const [errors, setErrors] = useState<DeliveryErrors>({});
  const [status, setStatus] = useState<LocationStatus>("idle");
  const [showPincode, setShowPincode] = useState(
    () => !isServiceable(initial?.pincode ?? DEFAULT_PINCODE),
  );

  const requestId = useRef(0);
  const autoArea = useRef("");
  const pincodeEdited = useRef(Boolean(initial?.pincode));
  const triedOnLoad = useRef(false);

  const setField = useCallback((key: keyof DeliveryErrors | "note", value: string) => {
    if (key === "pincode") pincodeEdited.current = true;
    setForm((f) => ({ ...f, [key]: value }));
    if (key !== "note") {
      setErrors((e) => omitError(e, key));
    }
  }, []);

  const applyCoordinates = useCallback(async (lat: number, lng: number) => {
    const id = ++requestId.current;
    setForm((f) => ({
      ...f,
      lat,
      lng,
      mapsUrl: `https://maps.google.com/?q=${lat},${lng}`,
    }));
    setStatus("found");
    setErrors((e) => omitError(e, "area"));

    try {
      const { area, pincode } = await reverseGeocode(lat, lng);
      if (id !== requestId.current) return;
      const previousArea = autoArea.current;
      autoArea.current = area;
      const usePincode = pincode.length === 6 && !pincodeEdited.current;

      setForm((f) => ({
        ...f,
        area: !f.area.trim() || f.area === previousArea ? area : f.area,
        pincode: usePincode ? pincode : f.pincode,
      }));
      if (usePincode) setShowPincode(!isServiceable(pincode));
    } catch {
      // Pin save ho chuka hai, colony manually likh sakte hain.
    }
  }, []);

  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus("failed");
      return;
    }
    setStatus("locating");

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        void applyCoordinates(coords.latitude, coords.longitude);
      },
      () => {
        setStatus("failed");
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 },
    );
  }, [applyCoordinates]);

  useEffect(() => {
    if (triedOnLoad.current) return;
    triedOnLoad.current = true;
    locate();
  }, [locate]);

  const removePin = useCallback(() => {
    requestId.current++;
    const filled = autoArea.current;
    autoArea.current = "";
    pincodeEdited.current = false;
    setForm((f) => ({
      ...f,
      area: f.area === filled ? "" : f.area,
      pincode: DEFAULT_PINCODE,
      lat: null,
      lng: null,
      mapsUrl: null,
    }));
    setErrors((e) => omitError(e, "pincode"));
    setShowPincode(false);
    setStatus("idle");
  }, []);

  const validate = useCallback(() => {
    const next = validateDelivery(form);
    setErrors(next);
    if (next.pincode) setShowPincode(true);
    const first = Object.keys(next)[0];
    if (first) {
      window.setTimeout(() => document.getElementById(`delivery-${first}`)?.focus(), 0);
    }
    return !first;
  }, [form]);

  return {
    form,
    errors,
    status,
    showPincode,
    setField,
    locate,
    applyCoordinates,
    removePin,
    validate,
  };
}