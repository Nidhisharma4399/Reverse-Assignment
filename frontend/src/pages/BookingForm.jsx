import React, { useState } from "react";
import { createBooking } from "../api/client.js";

const COLLECTION_TYPES = [
  "Household",
  "Apartment",
  "Office",
  "Retail Store",
  "Restaurant / Cafe",
];

const initialState = {
  customer_name: "",
  phone_number: "",
  email: "",
  address: "",
  collection_type: COLLECTION_TYPES[0],
  estimated_package_count: 1,
  preferred_collection_date: "",
  notes: "",
};

export default function BookingForm() {
  const [form, setForm] = useState(initialState);
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: name === "estimated_package_count" ? Number(value) : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setStatus(null);
    try {
      const payload = {
        ...form,
        preferred_collection_date: new Date(
          form.preferred_collection_date
        ).toISOString(),
      };
      const res = await createBooking(payload);
      setStatus({ type: "success", message: `Booking created: ${res.data.id}` });
      setForm(initialState);
    } catch (err) {
      const detail = err?.response?.data?.detail;
      setStatus({
        type: "error",
        message: Array.isArray(detail)
          ? detail.map((d) => d.msg).join(", ")
          : detail || "Something went wrong",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="card">
      <h1>Collection Booking Form</h1>
      <form onSubmit={handleSubmit} className="form-grid">
        <label>
          Customer Name
          <input
            name="customer_name"
            value={form.customer_name}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Phone Number
          <input
            name="phone_number"
            value={form.phone_number}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Email
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            required
          />
        </label>

        <label className="span-2">
          Address
          <input
            name="address"
            value={form.address}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Collection Type
          <select
            name="collection_type"
            value={form.collection_type}
            onChange={handleChange}
          >
            {COLLECTION_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>

        <label>
          Estimated Package Count
          <input
            type="number"
            min="1"
            name="estimated_package_count"
            value={form.estimated_package_count}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Preferred Collection Date
          <input
            type="date"
            name="preferred_collection_date"
            value={form.preferred_collection_date}
            onChange={handleChange}
            required
          />
        </label>

        <label className="span-2">
          Notes
          <textarea name="notes" value={form.notes} onChange={handleChange} />
        </label>

        <button type="submit" disabled={submitting} className="span-2">
          {submitting ? "Submitting..." : "Submit Booking"}
        </button>
      </form>

      {status && (
        <p className={status.type === "success" ? "success" : "error"}>
          {status.message}
        </p>
      )}
    </div>
  );
}
