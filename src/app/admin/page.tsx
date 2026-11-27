
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type ParkingSlot = {
  id: number;
  location_name: string;
  slot_number: string;
  current_status: string;
};

type CustomerProfile = {
  full_name: string;
  email: string;
  phone: string;
};

type Booking = {
  id: string;
  booking_reference: string;
  user_id: string;
  slot_id: number;
  booking_date: string;
  entry_time: string;
  exit_time: string;
  booking_status: string;
  parking_status: string | null;
  profiles: CustomerProfile | CustomerProfile[] | null;
};

export default function AdminPage() {
  const router = useRouter();

  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [location, setLocation] = useState("");
  const [slotNumber, setSlotNumber] = useState("");
  const [busy, setBusy] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editLocation, setEditLocation] = useState("");
  const [editSlotNumber, setEditSlotNumber] = useState("");

  async function loadData() {
    const { data: userData, error: userError } =
      await supabase.auth.getUser();

    if (userError || !userData.user) {
      router.replace("/login");
      return;
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", userData.user.id)
      .single();

    if (profileError || profile?.role !== "admin") {
      router.replace("/dashboard");
      return;
    }

    const { data: slotData, error: slotError } = await supabase
      .from("parking_slots")
      .select("*")
      .order("location_name");

    const { data: bookingData, error: bookingError } = await supabase
      .from("bookings")
      .select(`
        id,
        booking_reference,
        user_id,
        slot_id,
        booking_date,
        entry_time,
        exit_time,
        booking_status,
        parking_status,
        profiles (
          full_name,
          email,
          phone
        )
      `)
      .order("booking_date", { ascending: false });

    if (slotError || bookingError) {
      setMessage(
        slotError?.message ||
          bookingError?.message ||
          "Unable to load data."
      );
    } else {
      setSlots(slotData || []);
      setBookings((bookingData || []) as unknown as Booking[]);
      setMessage("");
    }

    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function addSlot(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    setMessage("");
    setBusy(true);

    try {
      const { error } = await supabase.from("parking_slots").insert([
        {
          location_name: location.trim(),
          slot_number: slotNumber.trim(),
          current_status: "Available",
        },
      ]);

      if (error) {
        setMessage("Unable to add slot: " + error.message);
        return;
      }

      setMessage("Parking slot added successfully!");
      setLocation("");
      setSlotNumber("");

      await loadData();
    } finally {
      setBusy(false);
    }
  }

  function startEditing(slot: ParkingSlot) {
    setEditingId(slot.id);
    setEditLocation(slot.location_name);
    setEditSlotNumber(slot.slot_number);
    setMessage("");
  }

  function cancelEditing() {
    setEditingId(null);
    setEditLocation("");
    setEditSlotNumber("");
  }

  async function updateSlot(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (editingId === null) return;

    setBusy(true);
    setMessage("");

    try {
      const { error } = await supabase
        .from("parking_slots")
        .update({
          location_name: editLocation.trim(),
          slot_number: editSlotNumber.trim(),
        })
        .eq("id", editingId);

      if (error) {
        setMessage("Unable to update slot: " + error.message);
        return;
      }

      setMessage("Parking slot updated successfully!");
      cancelEditing();
      await loadData();
    } finally {
      setBusy(false);
    }
  }

  async function updateStatus(id: number, status: string) {
    setBusy(true);
    setMessage("");

    try {
      const { data, error } = await supabase
        .from("parking_slots")
        .update({ current_status: status })
        .eq("id", id)
        .select("id");

      if (error) {
        setMessage("Unable to update status: " + error.message);
        return;
      }

      if (!data || data.length === 0) {
        setMessage("Status update blocked. Check your Supabase permissions.");
        return;
      }

      setMessage("Parking slot status updated!");
      await loadData();
    } finally {
      setBusy(false);
    }
  }

  // DELETE PARKING SLOT
  async function deleteSlot(slot: ParkingSlot) {
    const confirmed = window.confirm(
      `Are you sure you want to delete slot ${slot.slot_number} at ${slot.location_name}?`
    );

    if (!confirmed) return;

    setBusy(true);
    setMessage("");

    try {
      // Check booking history before deleting
      const { data: existingBookings, error: checkError } =
        await supabase
          .from("bookings")
          .select("id")
          .eq("slot_id", slot.id)
          .limit(1);

      if (checkError) {
        setMessage("Booking check failed: " + checkError.message);
        return;
      }

      if (existingBookings && existingBookings.length > 0) {
        setMessage(
          "This slot cannot be deleted because it has booking history."
        );
        return;
      }
console.log("Starting slot deletion:", slot.id);
      // Delete slot from Supabase
      const { data, error } = await supabase
        .from("parking_slots")
        .delete()
        .eq("id", slot.id)
        .select("id");
      console.log("Delete response:", { data, error });

      if (error) {
        setMessage("Delete failed: " + error.message);
        return;
      }

      // Check whether Supabase actually deleted the record
      if (!data || data.length === 0) {
        setMessage(
          "Deletion blocked. Check your Supabase DELETE permission or RLS policy."
        );
        return;
      }

      setMessage("Parking slot deleted successfully!");

      await loadData();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Unexpected deletion error."
      );
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  const total = slots.length;

  const available = slots.filter(
    (slot) => slot.current_status === "Available"
  ).length;

  const occupied = slots.filter(
    (slot) => slot.current_status === "Occupied"
  ).length;

  const reserved = bookings.filter(
    (booking) =>
      booking.booking_status === "Confirmed" &&
      booking.parking_status === "Reserved"
  ).length;

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f3f7f5] flex items-center justify-center">
        <p className="text-gray-700 font-medium">
          Loading Admin Dashboard...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f3f7f5] text-gray-900">
      <header className="w-full bg-white border-b border-gray-100">
        <div className="mx-auto max-w-6xl px-5 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="h-10 w-10 rounded-xl bg-green-800 text-white flex items-center justify-center font-bold text-xl">
              P
            </div>

            <div>
              <h1 className="text-xl font-extrabold text-gray-900">
                Smart<span className="text-amber-600">Park</span>
              </h1>
              <p className="text-[10px] text-gray-500">
                Park smarter. Save time.
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-5 text-sm text-gray-600">
            <button onClick={() => router.push("/dashboard")}>
              Dashboard
            </button>

            <button onClick={() => router.push("/my-bookings")}>
              My Bookings
            </button>

            <button onClick={logout}>
              Login
            </button>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-5 py-7">
        <section className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.2em] text-amber-700 uppercase mb-3">
              Management Console
            </p>

            <h2 className="text-2xl font-extrabold text-gray-900">
              SmartPark Admin Dashboard
            </h2>

            <p className="mt-2 text-sm text-gray-600">
              Manage parking spaces and customer reservations.
            </p>
          </div>

          <button
            onClick={logout}
            className="rounded-lg bg-green-100 px-5 py-2.5 text-sm font-semibold text-green-800"
          >
            Logout
          </button>
        </section>

        {message && (
          <div className="mb-5 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">
            {message}
          </div>
        )}

        {/* Statistics */}
        <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: "Total slots", value: total, color: "text-green-900" },
            { title: "Available", value: available, color: "text-green-700" },
            { title: "Occupied", value: occupied, color: "text-red-600" },
            { title: "Reserved", value: reserved, color: "text-amber-600" },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl bg-white p-5 shadow-sm border border-gray-100"
            >
              <p className="text-sm text-gray-600">{item.title}</p>
              <p className={`mt-2 text-3xl font-extrabold ${item.color}`}>
                {item.value}
              </p>
            </div>
          ))}
        </section>

        {/* Add Slot */}
        <section className="mb-6 rounded-xl bg-white p-5 shadow-sm border border-gray-100">
          <h3 className="mb-5 text-lg font-extrabold text-gray-900">
            Add parking slot
          </h3>

          <form
            onSubmit={addSlot}
            className="grid grid-cols-1 gap-4 md:grid-cols-3"
          >
            <div>
              <label className="mb-2 block text-xs font-semibold text-gray-700">
                Location name
              </label>

              <input
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Madhapur"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-3 text-sm text-gray-900 placeholder:text-gray-400"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-xs font-semibold text-gray-700">
                Slot number
              </label>

              <input
                value={slotNumber}
                onChange={(e) => setSlotNumber(e.target.value)}
                placeholder="e.g. A21"
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-3 text-sm text-gray-900 placeholder:text-gray-400"
                required
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-lg bg-green-800 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy ? "Please wait..." : "Add slot"}
              </button>
            </div>
          </form>
        </section>

        {/* Manage Slots */}
        <section className="mb-6 rounded-xl bg-white p-5 shadow-sm border border-gray-100">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-extrabold text-gray-900">
              Manage Parking Slots
            </h3>

            <span className="rounded-full bg-green-100 px-4 py-2 text-sm font-bold text-green-800">
              {total} Slots
            </span>
          </div>

          {slots.length === 0 ? (
            <p className="py-5 text-sm text-gray-500">
              No parking slots available.
            </p>
          ) : (
            <div className="space-y-3">
              {slots.map((slot) => (
                <div
                  key={slot.id}
                  className="rounded-lg border border-gray-100 p-4"
                >
                  {editingId === slot.id ? (
                    <form
                      onSubmit={updateSlot}
                      className="grid grid-cols-1 gap-3 md:grid-cols-3"
                    >
                      <input
                        value={editLocation}
                        onChange={(e) => setEditLocation(e.target.value)}
                        placeholder="Location name"
                        className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900"
                        required
                      />

                      <input
                        value={editSlotNumber}
                        onChange={(e) => setEditSlotNumber(e.target.value)}
                        placeholder="Slot number"
                        className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900"
                        required
                      />

                      <div className="flex gap-2">
                        <button
                          type="submit"
                          disabled={busy}
                          className="rounded-lg bg-green-800 px-4 py-2 text-sm font-semibold text-white"
                        >
                          Update
                        </button>

                        <button
                          type="button"
                          onClick={cancelEditing}
                          className="rounded-lg bg-gray-200 px-4 py-2 text-sm font-semibold text-gray-700"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="font-bold text-gray-900">
                          {slot.location_name}
                        </p>

                        <p className="mt-1 text-sm text-gray-500">
                          Slot {slot.slot_number}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={slot.current_status}
                          onChange={(e) =>
                            updateStatus(slot.id, e.target.value)
                          }
                          disabled={busy}
                          className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800"
                        >
                          <option value="Available">Available</option>
                          <option value="Occupied">Occupied</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => startEditing(slot)}
                          disabled={busy}
                          className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteSlot(slot)}
                          disabled={busy}
                          className="rounded-lg bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Customer Reservations */}
        <section className="mb-6 rounded-xl bg-white p-5 shadow-sm border border-gray-100">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-extrabold text-gray-900">
              Customer Reservations
            </h3>

            <span className="rounded-full bg-amber-100 px-4 py-2 text-sm font-bold text-amber-800">
              {bookings.length} Bookings
            </span>
          </div>

          {bookings.length === 0 ? (
            <p className="text-sm text-gray-500">
              No bookings found.
            </p>
          ) : (
            <div className="space-y-4">
              {bookings.map((booking) => {
                const customer = Array.isArray(booking.profiles)
                  ? booking.profiles[0]
                  : booking.profiles;

                const slot = slots.find(
                  (item) => item.id === booking.slot_id
                );

                return (
                  <div
                    key={booking.id}
                    className="rounded-lg border border-gray-100 p-4"
                  >
                    <h4 className="font-bold text-green-800">
                      {booking.booking_reference}
                    </h4>

                    <div className="mt-3 grid grid-cols-1 gap-3 text-sm text-gray-700 sm:grid-cols-2 lg:grid-cols-3">
                      <p>
                        <strong>Customer:</strong>{" "}
                        {customer?.full_name || "Not available"}
                      </p>

                      <p>
                        <strong>Email:</strong>{" "}
                        {customer?.email || "Not available"}
                      </p>

                      <p>
                        <strong>Phone:</strong>{" "}
                        {customer?.phone || "Not available"}
                      </p>

                      <p>
                        <strong>Location:</strong>{" "}
                        {slot?.location_name || "Not available"}
                      </p>

                      <p>
                        <strong>Slot:</strong>{" "}
                        {slot?.slot_number || booking.slot_id}
                      </p>

                      <p>
                        <strong>Date:</strong> {booking.booking_date}
                      </p>

                      <p>
                        <strong>Entry:</strong> {booking.entry_time}
                      </p>

                      <p>
                        <strong>Exit:</strong> {booking.exit_time}
                      </p>

                      <p>
                        <strong>Booking status:</strong>{" "}
                        {booking.booking_status}
                      </p>

                      <p>
                        <strong>Parking status:</strong>{" "}
                        {booking.parking_status || "Not set"}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <button
          onClick={() => router.push("/dashboard")}
          className="mb-6 text-sm font-semibold text-green-800 hover:underline"
        >
          ← Back to Customer Dashboard
        </button>
      </div>
    </main>
  );
}
