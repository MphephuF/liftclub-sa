import React, { useEffect, useState } from 'react';
import { ShieldCheck, Trash2, CheckCircle2, Flag, Car, Loader2, RefreshCw } from 'lucide-react';
import { supabase } from './lib/supabase';

interface AdminDashboardProps {
  onNotify: (msg: string) => void;
}

interface TripRow {
  id: string;
  driver_name: string;
  origin: string;
  destination: string;
  departure_time: string;
  price_per_seat: number;
  seats_available: number;
  status?: string;
}

interface ReportRow {
  id: string;
  trip_id: string;
  reporter_id: string;
  reason: string;
  details: string | null;
  status?: string;
  created_at: string;
}

export function AdminDashboard({ onNotify }: AdminDashboardProps) {
  const [trips, setTrips] = useState<TripRow[]>([]);
  const [reports, setReports] = useState<ReportRow[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAdminData = async () => {
    setLoading(true);
    const [{ data: tripData }, { data: reportData }] = await Promise.all([
      supabase.from('trips').select('*').order('created_at', { ascending: false }),
      supabase.from('reports').select('*').order('created_at', { ascending: false }),
    ]);

    if (tripData) setTrips(tripData);
    if (reportData) setReports(reportData);
    setLoading(false);
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const handleDeleteTrip = async (tripId: string) => {
    if (!confirm('Permanently remove this ride?')) return;
    const { error } = await supabase.from('trips').delete().eq('id', tripId);
    if (error) {
      onNotify('Error removing ride: ' + error.message);
      return;
    }
    onNotify('Ride removed by admin.');
    loadAdminData();
  };

  const handleDismissReport = async (reportId: string) => {
    const { error } = await supabase.from('reports').delete().eq('id', reportId);
    if (error) {
      onNotify('Error dismissing report: ' + error.message);
      return;
    }
    onNotify('Report resolved and removed.');
    loadAdminData();
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <Loader2 className="h-6 w-6 animate-spin text-[#6e6e73]" />
        <p className="mt-2 text-sm text-[#6e6e73]">Loading admin dashboard...</p>
      </div>
    );
  }

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Admin Dashboard</h2>
            <p className="text-xs text-[#6e6e73]">Manage reported rides and active listings.</p>
          </div>
        </div>
        <button
          onClick={loadAdminData}
          className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-4 py-2 text-xs font-medium hover:bg-black/5"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-3xl border border-black/5 bg-white p-6 shadow-sm">
          <p className="text-xs font-medium text-[#6e6e73]">Total Rides</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight">{trips.length}</p>
        </div>
        <div className="rounded-3xl border border-black/5 bg-white p-6 shadow-sm">
          <p className="text-xs font-medium text-[#6e6e73]">Open Reports</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-amber-600">{reports.length}</p>
        </div>
      </div>

      {/* Reports Section */}
      <div className="space-y-3">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          <Flag className="h-4 w-4 text-amber-600" />
          Reported Rides ({reports.length})
        </h3>
        {reports.length === 0 ? (
          <div className="rounded-3xl border border-black/5 bg-white p-8 text-center text-sm text-[#6e6e73]">
            No reports to review right now.
          </div>
        ) : (
          <div className="space-y-3">
            {reports.map((report) => {
              const relatedTrip = trips.find((t) => t.id === report.trip_id);
              return (
                <div
                  key={report.id}
                  className="flex flex-col justify-between gap-4 rounded-3xl border border-amber-200/70 bg-amber-50/40 p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1d1d1f]">{report.reason}</p>
                    {relatedTrip && (
                      <p className="mt-0.5 text-xs text-[#6e6e73]">
                        Ride: {relatedTrip.origin} → {relatedTrip.destination} (Driver: {relatedTrip.driver_name})
                      </p>
                    )}
                    {report.details && (
                      <p className="mt-1.5 text-xs text-[#1d1d1f]">{report.details}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {relatedTrip && (
                      <button
                        onClick={() => handleDeleteTrip(relatedTrip.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove Ride
                      </button>
                    )}
                    <button
                      onClick={() => handleDismissReport(report.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs font-medium hover:bg-black/5"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      Resolve
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* All Rides Section */}
      <div className="space-y-3">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          <Car className="h-4 w-4 text-[#1d1d1f]" />
          All Rides ({trips.length})
        </h3>
        {trips.length === 0 ? (
          <div className="rounded-3xl border border-black/5 bg-white p-8 text-center text-sm text-[#6e6e73]">
            No rides posted yet.
          </div>
        ) : (
          <div className="space-y-2">
            {trips.map((trip) => (
              <div
                key={trip.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/5 bg-white px-5 py-3.5"
              >
                <div>
                  <p className="text-sm font-semibold">
                    {trip.origin} → {trip.destination}
                  </p>
                  <p className="text-xs text-[#6e6e73]">
                    {trip.driver_name} · {trip.departure_time} · R{trip.price_per_seat} · {trip.seats_available} left
                  </p>
                </div>
                <button
                  onClick={() => handleDeleteTrip(trip.id)}
                  className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
