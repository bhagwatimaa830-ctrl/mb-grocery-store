import type { InputHTMLAttributes } from "react";
import type { useDeliveryForm } from "./useDeliveryForm";

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  id: string;
  label: string;
  error?: string | undefined;
};

function Field({ id, label, error, ...input }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`w-full rounded-lg border bg-transparent px-3 py-2.5 text-base ${
          error ? "border-red-600" : "border-gray-300"
        }`}
        {...input}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

export default function DeliveryDetails({
  delivery,
}: {
  delivery: ReturnType<typeof useDeliveryForm>;
}) {
  const {
    form,
    errors,
    status,
    setField,
    locate,
    removePin,
  } = delivery;

  return (
    <section aria-labelledby="delivery-heading" className="space-y-3">
      <h2 id="delivery-heading" className="text-lg font-semibold">
        Delivery details
      </h2>

      <button
        type="button"
        onClick={locate}
        disabled={status === "locating"}
        className="w-full rounded-lg border border-green-700 px-3 py-2.5 text-sm font-medium text-green-700 disabled:opacity-60"
      >
        {status === "locating" ? "Finding your location…" : "Use current location"}
      </button>

      <div aria-live="polite" className="text-sm">
        {status === "failed" && !form.mapsUrl && (
          <p className="text-gray-600">
            Location nahi mil paayi. Kripya apna address neeche likh dein.
          </p>
        )}
        {form.mapsUrl && (
          <p className="text-green-700">
            Location pin added.{" "}
            <a href={form.mapsUrl} target="_blank" rel="noreferrer" className="underline">
              Check on map
            </a>
            {" or "}
            <button type="button" onClick={removePin} className="underline">
              remove it
            </button>
          </p>
        )}
      </div>

      <Field
        id="delivery-fullName"
        label="Full name"
        autoComplete="name"
        value={form.fullName}
        {...(errors.fullName !== undefined ? { error: errors.fullName } : {})}
        onChange={(e) => setField("fullName", e.target.value)}
      />
      <Field
        id="delivery-mobile"
        label="Mobile number"
        type="tel"
        inputMode="numeric"
        autoComplete="tel-national"
        maxLength={16}
        value={form.mobile}
        {...(errors.mobile !== undefined ? { error: errors.mobile } : {})}
        onChange={(e) => setField("mobile", e.target.value)}
      />
      <Field
        id="delivery-house"
        label="House / flat number"
        autoComplete="address-line1"
        value={form.house}
        {...(errors.house !== undefined ? { error: errors.house } : {})}
        onChange={(e) => setField("house", e.target.value)}
      />
      <Field
        id="delivery-area"
        label="Colony / Area / Landmark"
        placeholder="e.g. Satellite Junction, near Vinayak Tower"
        autoComplete="address-line2"
        value={form.area}
        {...(errors.area !== undefined ? { error: errors.area } : {})}
        onChange={(e) => setField("area", e.target.value)}
      />
      <Field
        id="delivery-pincode"
        label="Pincode"
        inputMode="numeric"
        autoComplete="postal-code"
        maxLength={6}
        value={form.pincode}
        {...(errors.pincode !== undefined ? { error: errors.pincode } : {})}
        onChange={(e) => setField("pincode", e.target.value.replace(/\D/g, ""))}
      />
      <Field
        id="delivery-note"
        label="Delivery note (optional)"
        maxLength={120}
        value={form.note}
        onChange={(e) => setField("note", e.target.value)}
      />
    </section>
  );
}