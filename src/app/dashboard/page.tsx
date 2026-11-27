
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type ParkingSlot = {
  id: number;
  current_status: string;
  location_name: string;
  slot_number: string;
};

type ParkingSummary = {
  total_slots: number;
  available_slots: number;
  occupied_slots: number;
  reserved_slots: number;
};

export default function DashboardPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [slots, setSlots] = useState<ParkingSlot[]>([]);
  const [summary, setSummary] = useState<ParkingSummary>({
    total_slots: 0,
    available_slots: 0,
    occupied_slots: 0,
    reserved_slots: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadParkingData() {
    const { data: slotData, error: slotError } = await supabase
      .from("parking_slots")
      .select("id, current_status, location_name, slot_number")
      .order("location_name");

    if (slotError) {
      setError(slotError.message);
      return;
    }

    const { data: summaryData, error: summaryError } = await supabase
      .rpc("get_parking_summary")
      .single();

    if (summaryError) {
      setError(summaryError.message);
      return;
    }

    setSlots(slotData || []);
    setSummary(summaryData as ParkingSummary);
    setError("");
  }

  useEffect(() => {
    async function startDashboard() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        router.replace("/login");
        return;
      }

      setEmail(data.user.email || "");

      await loadParkingData();
      setLoading(false);
    }

    startDashboard();
  }, [router]);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  if (loading) {
    return (
      <p className="p-10 text-center text-gray-700">
        Loading SmartPark...
      </p>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 p-6">
      <div className="mx-auto max-w-6xl">

        <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-white p-6 shadow">
          <div>
            <h1 className="text-3xl font-bold text-green-800">
              SmartPark
            </h1>
            <p className="text-gray-500">
              Park Smarter, Save Time
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="rounded-lg bg-red-600 px-5 py-2 text-white"
          >
            Logout
          </button>
        </header>

        <section className="mt-8">
          <h2 className="text-2xl font-bold text-gray-800">
            Welcome to SmartPark!
          </h2>
          <p className="mt-2 text-gray-600">
            Logged in as: {email}
          </p>
        </section>

        <section className="mt-8">
          <h2 className="mb-4 text-xl font-bold text-gray-800">
            Parking Availability
          </h2>

          {error && (
            <p className="mb-4 rounded-lg bg-red-100 p-4 text-red-700">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">

            <div className="rounded-xl bg-white p-6 shadow">
              <p className="text-gray-500">Total Slots</p>
              <p className="mt-2 text-3xl font-bold text-gray-900">
                {summary.total_slots}
              </p>
            </div>

            <div className="rounded-xl bg-white p-6 shadow">
              <p className="text-gray-500">Available Slots</p>
              <p className="mt-2 text-3xl font-bold text-green-600">
                {summary.available_slots}
              </p>
            </div>

            <div className="rounded-xl bg-white p-6 shadow">
              <p className="text-gray-500">Occupied Slots</p>
              <p className="mt-2 text-3xl font-bold text-red-600">
                {summary.occupied_slots}
              </p>
            </div>

            <div className="rounded-xl bg-white p-6 shadow">
              <p className="text-gray-500">Reserved Slots</p>
              <p className="mt-2 text-3xl font-bold text-orange-500">
                {summary.reserved_slots}
              </p>
            </div>

          </div>

          <button
            onClick={loadParkingData}
            className="mt-5 rounded-lg bg-green-700 px-5 py-3 text-white"
          >
            Refresh Availability
          </button>
        </section>

        <section className="mt-8 rounded-xl bg-white p-6 shadow">
          <h2 className="mb-4 text-xl font-bold text-gray-900">
            Parking Locations
          </h2>

          {slots.length === 0 ? (
            <p className="text-gray-500">
              No parking slots found.
            </p>
          ) : (
            <div className="space-y-3">
              {slots.map((slot) => (
                <div
                  key={slot.id}
                  className="flex flex-wrap items-center justify-between gap-3 border-b py-3"
                >
                  <div>
                    <p className="font-semibold text-gray-900">
                      {slot.location_name}
                    </p>
                    <p className="text-sm text-gray-500">
                      Slot {slot.slot_number}
                    </p>
                  </div>

                  <span className="rounded-full bg-green-100 px-4 py-2 text-sm text-green-800">
                    {slot.current_status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

      </div>
    </main>
  );
}
