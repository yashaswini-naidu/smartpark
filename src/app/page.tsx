
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../lib/supabase";

type ParkingSummary = {
  total_slots: number;
  available_slots: number;
  occupied_slots: number;
  reserved_slots: number;
};

export default function Home() {
  const [summary, setSummary] = useState<ParkingSummary>({
    total_slots: 0,
    available_slots: 0,
    occupied_slots: 0,
    reserved_slots: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadSummary() {
    const { data, error } = await supabase
      .rpc("get_parking_summary")
      .single();

    if (error) {
      setError(error.message);
    } else {
      setSummary(data as ParkingSummary);
      setError("");
    }

    setLoading(false);
  }

  useEffect(() => {
    loadSummary();
  }, []);

  return (
    <main className="min-h-screen bg-[#f3f7f5] text-gray-900">

      <header className="bg-white border-b border-gray-100">
        <div className="mx-auto max-w-6xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">

          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-green-800 text-xl font-bold text-white">
              P
            </div>

            <div>
              <h1 className="text-2xl font-extrabold text-gray-900">
                Smart<span className="text-amber-600">Park</span>
              </h1>
              <p className="text-xs text-gray-500">
                Park smarter. Save time.
              </p>
            </div>
          </div>

          <nav className="flex items-center gap-5 text-sm font-medium text-gray-600">
            <Link href="/" className="hover:text-green-800">
              Home
            </Link>
            <Link href="/dashboard" className="hover:text-green-800">
              Dashboard
            </Link>
            <Link href="/my-bookings" className="hover:text-green-800">
              My Bookings
            </Link>
            <Link href="/login" className="hover:text-green-800">
              Login
            </Link>
          </nav>

        </div>
      </header>

      <section className="mx-auto max-w-6xl px-5 py-16 text-center">

        <p className="mb-4 text-xs font-bold tracking-[0.25em] text-amber-700 uppercase">
          Smart Parking Availability and Reservation
        </p>

        <h2 className="text-4xl font-extrabold leading-tight text-gray-900 md:text-5xl">
          Find Your Parking.
          <br />
          <span className="text-green-800">
            Reserve with Ease.
          </span>
        </h2>

        <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-gray-600">
          Discover parking locations, check available spaces and reserve
          your parking slot in advance with SmartPark.
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link
            href="/login"
            className="rounded-lg bg-green-800 px-7 py-3 font-semibold text-white hover:bg-green-900"
          >
            Book a Parking Slot
          </Link>

          <Link
            href="/register"
            className="rounded-lg border border-green-800 bg-white px-7 py-3 font-semibold text-green-800 hover:bg-green-50"
          >
            Create Account
          </Link>
        </div>

      </section>

      <section className="mx-auto max-w-6xl px-5 pb-16">

        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-2xl font-extrabold text-gray-900">
              Parking Availability
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Current parking system overview
            </p>
          </div>

          <button
            onClick={loadSummary}
            className="rounded-lg bg-green-100 px-4 py-2 text-sm font-semibold text-green-800 hover:bg-green-200"
          >
            Refresh
          </button>
        </div>

        {error && (
          <p className="mb-4 rounded-lg bg-red-100 p-4 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">

          <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Total Slots</p>
            <p className="mt-3 text-3xl font-extrabold text-gray-900">
              {loading ? "..." : summary.total_slots}
            </p>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Available</p>
            <p className="mt-3 text-3xl font-extrabold text-green-700">
              {loading ? "..." : summary.available_slots}
            </p>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Occupied</p>
            <p className="mt-3 text-3xl font-extrabold text-red-600">
              {loading ? "..." : summary.occupied_slots}
            </p>
          </div>

          <div className="rounded-xl border border-gray-100 bg-white p-6 shadow-sm">
            <p className="text-sm text-gray-500">Reserved</p>
            <p className="mt-3 text-3xl font-extrabold text-amber-600">
              {loading ? "..." : summary.reserved_slots}
            </p>
          </div>

        </div>

      </section>

      <footer className="border-t border-gray-200 bg-white py-6 text-center text-sm text-gray-500">
        © {new Date().getFullYear()} SmartPark. Park Smarter, Save Time.
      </footer>

    </main>
  );
}
