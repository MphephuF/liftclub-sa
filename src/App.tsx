import React, { useEffect, useMemo, useState } from 'react';
import {
  Car,
  MapPin,
  Calendar,
  Users,
  ShieldCheck,
  MessageCircle,
  Plus,
  Search,
  Share2,
  X,
  Star,
  ArrowRight,
  Loader2,
  LogIn,
  LogOut,
  Trash2,
  Navigation,
  CheckCircle2,
  Flag,
} from 'lucide-react';
import type { User } from '@supabase/supabase-js';
import { supabase } from './lib/supabase';
import AuthModal from './AuthModal';
import MapPicker from './MapPicker';
import LegalModal, { type LegalPage } from './LegalModal';
import { AdminDashboard } from './AdminDashboard';

interface Trip {
  id: string;
  driver_id?: string | null;
  driver_name: string;
  driver_rating: number;
  is_verified: boolean;
  phone: string;
  car_model: string;
  car_color: string;
  plate_number: string;
  origin: string;
  destination: string;
  pickup_details: string;
  pickup_lat?: number | null;
  pickup_lng?: number | null;
  departure_time: string;
  seats_available: number;
  price_per_seat: number;
  status?: string;
}

interface Booking {
  id: string;
  trip_id: string;
  passenger_id?: string | null;
  passenger_name: string;
  passenger_phone?: string | null;
  seats_booked: number;
  status: string;
  created_at: string;
}

type Tab = 'explore' | 'bookings' | 'rides' | 'admin';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>('explore');
  const [legalPage, setLegalPage] = useState<LegalPage | null>(null);
  const [myRatings, setMyRatings] = useState<Record<string, number>>({});

  const [trips, setTrips] = useState<Trip[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchFrom, setSearchFrom] = useState('');
  const [searchTo, setSearchTo] = useState('');
  const [showPostModal, setShowPostModal] = useState(false);
  const [mapPreviewTrip, setMapPreviewTrip] = useState<Trip | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Report modal state
  const [reportTrip, setReportTrip] = useState<Trip | null>(null);
  const [reportReason, setReportReason] = useState('Unsafe driving');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);

  // Post a ride form state
  const [newDriverName, setNewDriverName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newOrigin, setNewOrigin] = useState('');
  const [newDestination, setNewDestination] = useState('');
  const [newPickup, setNewPickup] = useState('');
  const [newPickupLat, setNewPickupLat] = useState<number | null>(null);
  const [newPickupLng, setNewPickupLng] = useState<number | null>(null);
  const [newTime, setNewTime] = useState('Today, 17:45');
  const [newCar, setNewCar] = useState('');
  const [newColor, setNewColor] = useState('');
  const [newPlate, setNewPlate] = useState('');
  const [newSeats, setNewSeats] = useState(3);
  const [newPrice, setNewPrice] = useState(60);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  // Auth listener
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });
    return () => subscription.unsubscribe();
  }, []);

  // Check if current user is admin
  useEffect(() => {
    if (!user) {
      setIsAdmin(false);
      return;
    }
    supabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .maybeSingle()
      .then(({ data }) => {
        setIsAdmin(data?.role === 'admin');
      });
  }, [user]);

  useEffect(() => {
    if (user?.user_metadata?.full_name && !newDriverName) {
      setNewDriverName(user.user_metadata.full_name);
    }
  }, [user]);

  // Load current user's previous ratings
  useEffect(() => {
    if (!user) {
      setMyRatings({});
      return;
    }
    supabase
      .from('ratings')
      .select('trip_id, stars')
      .eq('rater_id', user.id)
      .then(({ data }) => {
        if (!data) return;
        const map: Record<string, number> = {};
        data.forEach((r) => {
          map[r.trip_id] = r.stars;
        });
        setMyRatings(map);
      });
  }, [user]);

  // Fetch trips & bookings
  const fetchData = async () => {
    setLoading(true);
    const [{ data: tripData }, { data: bookingData }] = await Promise.all([
      supabase.from('trips').select('*').order('created_at', { ascending: false }),
      supabase.from('bookings').select('*').order('created_at', { ascending: false }),
    ]);

    if (tripData) setTrips(tripData);
    if (bookingData) setBookings(bookingData);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();

    const channel = supabase
      .channel('liftclub-live')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trips' }, () => {
        fetchData();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, () => {
        fetchData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const myBookedTripIds = useMemo(() => {
    if (!user) return [];
    return bookings.filter((b) => b.passenger_id === user.id).map((b) => b.trip_id);
  }, [bookings, user]);

  const myBookedTrips = useMemo(() => {
    return trips.filter((t) => myBookedTripIds.includes(t.id));
  }, [trips, myBookedTripIds]);

  const myHostedTrips = useMemo(() => {
    if (!user) return [];
    return trips.filter((t) => t.driver_id === user.id);
  }, [trips, user]);

  const filteredTrips = useMemo(() => {
    return trips.filter(
      (trip) =>
        trip.origin.toLowerCase().includes(searchFrom.toLowerCase()) &&
        trip.destination.toLowerCase().includes(searchTo.toLowerCase())
    );
  }, [trips, searchFrom, searchTo]);

  const handleRequestSeat = async (trip: Trip) => {
    if (!user) {
      setShowAuthModal(true);
      return;
    }
    if (myBookedTripIds.includes(trip.id) || trip.seats_available <= 0) return;

    const passengerName =
      user.user_metadata?.full_name || user.email?.split('@')[0] || 'Passenger';
    const newSeatsLeft = trip.seats_available - 1;

    const { error } = await supabase.from('bookings').insert([
      {
        trip_id: trip.id,
        passenger_id: user.id,
        passenger_name: passengerName,
        passenger_phone: user.email || '',
        seats_booked: 1,
        status: 'confirmed',
      },
    ]);

    if (error) {
      notify('Could not reserve seat. Please try again.');
      return;
    }

    await supabase.from('trips').update({ seats_available: newSeatsLeft }).eq('id', trip.id);
    notify(`Seat reserved for ${trip.origin} → ${trip.destination}`);
    fetchData();
  };

  const handleCancelBooking = async (trip: Trip) => {
    if (!user) return;
    const booking = bookings.find(
      (b) => b.trip_id === trip.id && b.passenger_id === user.id
    );
    if (!booking) return;

    await supabase.from('bookings').delete().eq('id', booking.id);
    await supabase
      .from('trips')
      .update({ seats_available: trip.seats_available + 1 })
      .eq('id', trip.id);
    notify('Booking cancelled.');
    fetchData();
  };

  const handleRateTrip = async (tripId: string, stars: number) => {
    if (!user) return;
    const { error } = await supabase
      .from('ratings')
      .upsert(
        { trip_id: tripId, rater_id: user.id, stars },
        { onConflict: 'trip_id,rater_id' }
      );

    if (error) {
      notify('Could not save rating.');
      return;
    }
    setMyRatings((prev) => ({ ...prev, [tripId]: stars }));
    notify(`Rated ${stars} star${stars === 1 ? '' : 's'}. Thanks!`);
    fetchData();
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !reportTrip) return;

    setReporting(true);
    const { error } = await supabase.from('reports').insert([
      {
        trip_id: reportTrip.id,
        reporter_id: user.id,
        reason: reportReason,
        details: reportDetails.trim() || null,
      },
    ]);
    setReporting(false);

    if (error) {
      notify('Could not submit report. Please try again.');
      return;
    }

    setReportTrip(null);
    setReportReason('Unsafe driving');
    setReportDetails('');
    notify('Report submitted to admin.');
  };

  const handlePostRide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setShowPostModal(false);
      setShowAuthModal(true);
      return;
    }

    setSubmitting(true);
    const formattedPhone = newPhone.replace(/\D/g, '').replace(/^0/, '27');

    const { error } = await supabase.from('trips').insert([
      {
        driver_id: user.id,
        driver_name: newDriverName.trim(),
        driver_rating: 5.0,
        is_verified: false,
        phone: formattedPhone || '27820000000',
        car_model: newCar.trim(),
        car_color: newColor.trim() || 'Silver',
        plate_number: newPlate.trim().toUpperCase(),
        origin: newOrigin.trim(),
        destination: newDestination.trim(),
        pickup_details: newPickup.trim() || 'Confirm exact pickup on WhatsApp',
        pickup_lat: newPickupLat,
        pickup_lng: newPickupLng,
        departure_time: newTime.trim(),
        seats_available: newSeats,
        price_per_seat: newPrice,
        status: 'scheduled',
      },
    ]);

    setSubmitting(false);

    if (error) {
      notify('Error posting ride: ' + error.message);
      return;
    }

    setShowPostModal(false);
    setNewOrigin('');
    setNewDestination('');
    setNewPickup('');
    setNewPickupLat(null);
    setNewPickupLng(null);
    setNewCar('');
    setNewColor('');
    setNewPlate('');
    setActiveTab('rides');
    notify('Your ride is live.');
    fetchData();
  };

  const handleCompleteTrip = async (tripId: string) => {
    const { error } = await supabase
      .from('trips')
      .update({ status: 'completed' })
      .eq('id', tripId);

    if (error) {
      notify('Could not mark trip completed.');
      return;
    }
    notify('Trip completed! Passengers can now leave a rating.');
    fetchData();
  };

  const handleDeleteTrip = async (tripId: string) => {
    if (!confirm('Remove this ride?')) return;
    await supabase.from('trips').delete().eq('id', tripId);
    notify('Ride removed.');
    fetchData();
  };

  const getWhatsAppLink = (trip: Trip) => {
    const text = encodeURIComponent(
      `Hi ${trip.driver_name}, I reserved a seat on LiftClub SA from ${trip.origin} to ${trip.destination} (${trip.departure_time}).`
    );
    return `https://wa.me/${trip.phone}?text=${text}`;
  };

  const handleShareSafety = (trip: Trip) => {
    const mapLink =
      trip.pickup_lat && trip.pickup_lng
        ? `\nPickup Pin: https://www.openstreetmap.org/?mlat=${trip.pickup_lat}&mlon=${trip.pickup_lng}#map=15/${trip.pickup_lat}/${trip.pickup_lng}`
        : '';
    const msg = `LiftClub SA Safety Share\nDriver: ${trip.driver_name}\nCar: ${trip.car_color} ${trip.car_model} (${trip.plate_number})\nRoute: ${trip.origin} → ${trip.destination}\nPickup: ${trip.pickup_details}\nTime: ${trip.departure_time}${mapLink}`;
    navigator.clipboard.writeText(msg);
    notify('Safety details copied to clipboard.');
  };

  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || '';

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f5f7] text-left text-[#1d1d1f] antialiased">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#1d1d1f] px-5 py-2.5 text-sm font-medium text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}

      {/* Minimalist Glass Header */}
      <header className="sticky top-0 z-20 border-b border-black/5 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <button
            onClick={() => setActiveTab('explore')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1d1d1f] text-white">
              <Car className="h-4.5 w-4.5" />
            </div>
            <span className="text-[17px] font-semibold tracking-tight">LiftClub SA</span>
          </button>

          {/* Segmented Control (Desktop) */}
          <nav className="hidden items-center gap-1 rounded-full bg-black/5 p-1 sm:flex">
            {(
              [
                ['explore', 'Explore'],
                ['bookings', `Bookings${myBookedTrips.length ? ` (${myBookedTrips.length})` : ''}`],
                ['rides', `My Rides${myHostedTrips.length ? ` (${myHostedTrips.length})` : ''}`],
                ...(isAdmin ? [['admin', 'Admin']] : []),
              ] as [Tab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
                  activeTab === key
                    ? 'bg-white text-[#1d1d1f] shadow-sm'
                    : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <button
                onClick={() => supabase.auth.signOut()}
                title={`Signed in as ${displayName}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs font-medium text-[#1d1d1f] transition hover:bg-black/5"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            ) : (
              <button
                onClick={() => setShowAuthModal(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3.5 py-1.5 text-xs font-medium text-[#1d1d1f] transition hover:bg-black/5"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign In
              </button>
            )}
            <button
              onClick={() => (user ? setShowPostModal(true) : setShowAuthModal(true))}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Post Ride
            </button>
          </div>
        </div>

        {/* Mobile Segmented Control */}
        <div className="border-t border-black/5 px-4 py-2 sm:hidden">
          <div className={`grid gap-1 rounded-full bg-black/5 p-1 ${isAdmin ? 'grid-cols-4' : 'grid-cols-3'}`}>
            {(
              [
                ['explore', 'Explore'],
                ['bookings', `Bookings (${myBookedTrips.length})`],
                ['rides', `My Rides (${myHostedTrips.length})`],
                ...(isAdmin ? [['admin', 'Admin']] : []),
              ] as [Tab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => setActiveTab(key)}
                className={`rounded-full py-1.5 text-xs font-medium transition ${
                  activeTab === key ? 'bg-white text-[#1d1d1f] shadow-sm' : 'text-[#6e6e73]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Hero Search (Explore Tab) */}
      {activeTab === 'explore' && (
        <section className="border-b border-black/5 bg-white">
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
            <h1 className="text-3xl font-semibold tracking-tight text-[#1d1d1f] sm:text-5xl">
              Travel together.
            </h1>
            <p className="mt-2 max-w-xl text-base text-[#6e6e73]">
              Trusted daily commutes and inter-city lifts across South Africa. Simple, safe, direct.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="relative">
                <MapPin className="absolute left-4 top-3.5 h-4 w-4 text-emerald-600" />
                <input
                  type="text"
                  placeholder="From — e.g. Joburg, Sandton"
                  value={searchFrom}
                  onChange={(e) => setSearchFrom(e.target.value)}
                  className="w-full rounded-2xl border border-black/10 bg-[#f5f5f7] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-emerald-600 focus:bg-white"
                />
              </div>
              <div className="relative">
                <Search className="absolute left-4 top-3.5 h-4 w-4 text-[#86868b]" />
                <input
                  type="text"
                  placeholder="To — e.g. Pretoria, Polokwane"
                  value={searchTo}
                  onChange={(e) => setSearchTo(e.target.value)}
                  className="w-full rounded-2xl border border-black/10 bg-[#f5f5f7] py-3 pl-11 pr-4 text-sm outline-none transition focus:border-emerald-600 focus:bg-white"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Main Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24">
            <Loader2 className="h-6 w-6 animate-spin text-[#6e6e73]" />
            <p className="mt-3 text-sm text-[#6e6e73]">Syncing live rides...</p>
          </div>
        ) : activeTab === 'explore' ? (
          <>
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-sm font-medium text-[#6e6e73]">
                {filteredTrips.length} {filteredTrips.length === 1 ? 'ride' : 'rides'} available
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Live
              </span>
            </div>

            {filteredTrips.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-black/15 bg-white p-14 text-center">
                <p className="text-sm font-medium text-[#1d1d1f]">No rides match that route.</p>
                <p className="mt-1 text-xs text-[#6e6e73]">Clear your filters or post a ride.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                {filteredTrips.map((trip) => {
                  const isBooked = myBookedTripIds.includes(trip.id);
                  const isOwner = Boolean(user && trip.driver_id === user.id);

                  return (
                    <article
                      key={trip.id}
                      className="flex flex-col justify-between rounded-3xl border border-black/5 bg-white p-6 shadow-[0_2px_12px_rgba(0,0,0,0.03)] transition hover:shadow-[0_8px_24px_rgba(0,0,0,0.06)]"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5 text-lg font-semibold tracking-tight text-[#1d1d1f]">
                              <span>{trip.origin}</span>
                              <ArrowRight className="h-4 w-4 text-[#86868b]" />
                              <span>{trip.destination}</span>
                            </div>
                            <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#6e6e73]">
                              <Calendar className="h-3.5 w-3.5 shrink-0" />
                              {trip.departure_time}
                            </p>
                            <p className="mt-1 text-xs text-[#6e6e73]">{trip.pickup_details}</p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-xl font-semibold tracking-tight text-[#1d1d1f]">
                              R{trip.price_per_seat}
                            </p>
                            <p className="text-[11px] text-[#86868b]">per seat</p>
                          </div>
                        </div>

                        <div className="my-5 border-t border-black/5 pt-4">
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-sm font-medium text-[#1d1d1f]">
                              {trip.driver_name}
                              {trip.is_verified && (
                                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                              )}
                            </span>
                            <span className="flex items-center gap-1 text-xs font-medium text-[#6e6e73]">
                              <Star className="h-3.5 w-3.5 fill-[#1d1d1f] text-[#1d1d1f]" />
                              {trip.driver_rating}
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6e6e73]">
                            <span>
                              {trip.car_color} {trip.car_model} · {trip.plate_number}
                            </span>
                            <span className="font-medium text-[#1d1d1f]">
                              {trip.seats_available} left
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {trip.pickup_lat && trip.pickup_lng && (
                          <button
                            onClick={() => setMapPreviewTrip(trip)}
                            className="inline-flex items-center justify-center rounded-full border border-black/10 px-3.5 py-2.5 text-xs font-medium text-[#1d1d1f] transition hover:bg-black/5"
                            title="View pickup on map"
                          >
                            <Navigation className="h-3.5 w-3.5" />
                          </button>
                        )}

                        {isOwner ? (
                          <button
                            onClick={() => setActiveTab('rides')}
                            className="flex-1 rounded-full bg-black/5 py-2.5 text-xs font-semibold text-[#1d1d1f] transition hover:bg-black/10"
                          >
                            Manage Your Ride
                          </button>
                        ) : !isBooked ? (
                          <button
                            onClick={() => handleRequestSeat(trip)}
                            disabled={trip.seats_available === 0 || trip.status === 'completed'}
                            className="flex-1 rounded-full bg-[#1d1d1f] py-2.5 text-xs font-semibold text-white transition hover:bg-black disabled:bg-black/10 disabled:text-[#86868b]"
                          >
                            {trip.status === 'completed'
                              ? 'Completed'
                              : trip.seats_available === 0
                              ? 'Full'
                              : 'Request Seat'}
                          </button>
                        ) : (
                          <>
                            <a
                              href={getWhatsAppLink(trip)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-emerald-600 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              WhatsApp
                            </a>
                            <button
                              onClick={() => handleShareSafety(trip)}
                              className="inline-flex items-center justify-center rounded-full border border-black/10 px-3.5 py-2.5 text-xs font-medium text-[#1d1d1f] transition hover:bg-black/5"
                            >
                              <Share2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        ) : activeTab === 'bookings' ? (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold tracking-tight">Your Bookings</h2>
            {!user ? (
              <div className="rounded-3xl bg-white p-12 text-center shadow-sm">
                <p className="text-sm text-[#6e6e73]">Sign in to view your reserved seats.</p>
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="mt-4 rounded-full bg-[#1d1d1f] px-5 py-2 text-xs font-semibold text-white"
                >
                  Sign In
                </button>
              </div>
            ) : myBookedTrips.length === 0 ? (
              <div className="rounded-3xl bg-white p-12 text-center shadow-sm">
                <p className="text-sm text-[#6e6e73]">You haven't booked any rides yet.</p>
              </div>
            ) : (
              myBookedTrips.map((trip) => (
                <div
                  key={trip.id}
                  className="flex flex-col justify-between gap-4 rounded-3xl border border-black/5 bg-white p-6 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-lg font-semibold">
                      {trip.origin} → {trip.destination}
                    </p>
                    <p className="mt-1 text-xs text-[#6e6e73]">
                      {trip.departure_time} · Driver: {trip.driver_name} · {trip.car_model} ({trip.plate_number})
                    </p>
                    {trip.status === 'completed' ? (
                      <div className="mt-2 flex items-center gap-1">
                        <span className="mr-1 text-[11px] text-[#86868b]">Rate driver:</span>
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => handleRateTrip(trip.id, star)}
                            className="transition hover:scale-110"
                            title={`Rate ${star} star${star === 1 ? '' : 's'}`}
                          >
                            <Star
                              className={`h-4 w-4 ${
                                (myRatings[trip.id] ?? 0) >= star
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-black/20 hover:text-amber-300'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-[11px] text-[#86868b]">
                        Rating unlocks once the driver completes this trip.
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={getWhatsAppLink(trip)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp Driver
                    </a>
                    <button
                      onClick={() => handleShareSafety(trip)}
                      className="rounded-full border border-black/10 px-3.5 py-2 text-xs font-medium hover:bg-black/5"
                    >
                      Safety Share
                    </button>
                    <button
                      onClick={() => setReportTrip(trip)}
                      className="inline-flex items-center gap-1 rounded-full border border-amber-200 px-3.5 py-2 text-xs font-medium text-amber-700 hover:bg-amber-50"
                      title="Report an issue with this ride"
                    >
                      <Flag className="h-3.5 w-3.5" />
                      Report
                    </button>
                    {trip.status !== 'completed' && (
                      <button
                        onClick={() => handleCancelBooking(trip)}
                        className="rounded-full border border-red-200 px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </section>
        ) : activeTab === 'admin' && isAdmin ? (
          <AdminDashboard onNotify={notify} />
        ) : (
          <section className="space-y-4">
            <h2 className="text-xl font-semibold tracking-tight">Rides You Posted</h2>
            {!user ? (
              <div className="rounded-3xl bg-white p-12 text-center shadow-sm">
                <p className="text-sm text-[#6e6e73]">Sign in to post and manage rides.</p>
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="mt-4 rounded-full bg-[#1d1d1f] px-5 py-2 text-xs font-semibold text-white"
                >
                  Sign In
                </button>
              </div>
            ) : myHostedTrips.length === 0 ? (
              <div className="rounded-3xl bg-white p-12 text-center shadow-sm">
                <p className="text-sm text-[#6e6e73]">You haven't posted any rides yet.</p>
              </div>
            ) : (
              myHostedTrips.map((trip) => {
                const tripPassengers = bookings.filter((b) => b.trip_id === trip.id);
                return (
                  <div
                    key={trip.id}
                    className="rounded-3xl border border-black/5 bg-white p-6 shadow-sm"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <p className="text-lg font-semibold">
                          {trip.origin} → {trip.destination}
                        </p>
                        <p className="mt-1 text-xs text-[#6e6e73]">
                          {trip.departure_time} · R{trip.price_per_seat}/seat · {trip.seats_available} left
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {trip.status !== 'completed' ? (
                          <button
                            onClick={() => handleCompleteTrip(trip.id)}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mark Completed
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
                            Completed
                          </span>
                        )}
                        <button
                          onClick={() => handleDeleteTrip(trip.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Remove
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 border-t border-black/5 pt-4">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-[#1d1d1f]">
                        <Users className="h-3.5 w-3.5" />
                        Passengers ({tripPassengers.length})
                      </p>
                      {tripPassengers.length === 0 ? (
                        <p className="mt-1 text-xs text-[#86868b]">
                          No bookings yet — passengers will appear here in real time.
                        </p>
                      ) : (
                        <ul className="mt-2 space-y-1.5">
                          {tripPassengers.map((p) => (
                            <li
                              key={p.id}
                              className="flex items-center justify-between rounded-xl bg-[#f5f5f7] px-3 py-2 text-xs"
                            >
                              <span className="font-medium text-[#1d1d1f]">{p.passenger_name}</span>
                              <span className="text-[#6e6e73]">{p.passenger_phone || 'Confirmed'}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-16 border-t border-black/5 bg-white">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-[#6e6e73] sm:flex-row sm:px-6">
          <p>© 2026 LiftClub SA. Built for South African commuters.</p>
          <div className="flex items-center gap-5">
            <button onClick={() => setLegalPage('terms')} className="hover:text-[#1d1d1f]">
              Terms &amp; Conditions
            </button>
            <button onClick={() => setLegalPage('privacy')} className="hover:text-[#1d1d1f]">
              Privacy Policy
            </button>
            <button onClick={() => setLegalPage('safety')} className="hover:text-[#1d1d1f]">
              Safety
            </button>
          </div>
        </div>
      </footer>

      {/* Report Ride Modal */}
      {reportTrip && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="text-base font-semibold tracking-tight">Report Ride</h3>
                <p className="text-xs text-[#6e6e73]">
                  {reportTrip.origin} → {reportTrip.destination} · {reportTrip.driver_name}
                </p>
              </div>
              <button
                onClick={() => setReportTrip(null)}
                className="rounded-full p-1.5 hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitReport} className="space-y-3">
              <label className="block text-xs text-[#6e6e73]">
                Reason
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-3.5 py-2.5 text-sm text-[#1d1d1f] outline-none focus:border-emerald-600 focus:bg-white"
                >
                  <option value="Unsafe driving">Unsafe driving</option>
                  <option value="No-show / Late">No-show / Late</option>
                  <option value="Wrong car / plate">Wrong car / plate</option>
                  <option value="Harassment / Misconduct">Harassment / Misconduct</option>
                  <option value="Other">Other</option>
                </select>
              </label>
              <label className="block text-xs text-[#6e6e73]">
                Details (optional)
                <textarea
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Share any details to help our admin team review..."
                  className="mt-1 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-3.5 py-2.5 text-sm text-[#1d1d1f] outline-none focus:border-emerald-600 focus:bg-white"
                />
              </label>
              <button
                type="submit"
                disabled={reporting}
                className="w-full rounded-full bg-[#1d1d1f] py-2.5 text-xs font-semibold text-white transition hover:bg-black disabled:opacity-60"
              >
                {reporting ? 'Submitting...' : 'Submit Report'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Pickup Map Preview Modal */}
      {mapPreviewTrip && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold">{mapPreviewTrip.origin} Pickup Spot</h3>
                <p className="text-xs text-[#6e6e73]">{mapPreviewTrip.pickup_details}</p>
              </div>
              <button
                onClick={() => setMapPreviewTrip(null)}
                className="rounded-full p-1.5 hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <MapPicker
              lat={mapPreviewTrip.pickup_lat}
              lng={mapPreviewTrip.pickup_lng}
              readOnly
              height="280px"
            />
          </div>
        </div>
      )}

      {/* Post a Ride Modal */}
      {showPostModal && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-lg font-semibold tracking-tight">Post a Ride</h3>
              <button
                onClick={() => setShowPostModal(false)}
                className="rounded-full p-1.5 hover:bg-black/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handlePostRide} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="Your name"
                  value={newDriverName}
                  onChange={(e) => setNewDriverName(e.target.value)}
                  className="w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                />
                <input
                  required
                  placeholder="WhatsApp (082...)"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  placeholder="From (e.g. Joburg)"
                  value={newOrigin}
                  onChange={(e) => setNewOrigin(e.target.value)}
                  className="w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                />
                <input
                  required
                  placeholder="To (e.g. Pretoria)"
                  value={newDestination}
                  onChange={(e) => setNewDestination(e.target.value)}
                  className="w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                />
              </div>

              <input
                placeholder="Pickup landmark (e.g. Park Station entrance)"
                value={newPickup}
                onChange={(e) => setNewPickup(e.target.value)}
                className="w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
              />

              <div>
                <p className="mb-1.5 text-xs font-medium text-[#6e6e73]">
                  Optional: Tap the map to pin exact pickup spot
                </p>
                <MapPicker
                  lat={newPickupLat}
                  lng={newPickupLng}
                  onSelect={(lat, lng) => {
                    setNewPickupLat(lat);
                    setNewPickupLng(lng);
                  }}
                />
              </div>

              <input
                required
                placeholder="Departure time (e.g. Today, 17:45)"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className="w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
              />

              <div className="grid grid-cols-3 gap-2">
                <input
                  required
                  placeholder="Car"
                  value={newCar}
                  onChange={(e) => setNewCar(e.target.value)}
                  className="w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                />
                <input
                  placeholder="Color"
                  value={newColor}
                  onChange={(e) => setNewColor(e.target.value)}
                  className="w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                />
                <input
                  required
                  placeholder="Plate (GP)"
                  value={newPlate}
                  onChange={(e) => setNewPlate(e.target.value)}
                  className="w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-3 py-2.5 text-sm outline-none focus:border-emerald-600 focus:bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="text-xs text-[#6e6e73]">
                  Seats
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={newSeats}
                    onChange={(e) => setNewSeats(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </label>
                <label className="text-xs text-[#6e6e73]">
                  Price per seat (R)
                  <input
                    type="number"
                    min={0}
                    value={newPrice}
                    onChange={(e) => setNewPrice(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-black/10 bg-[#f5f5f7] px-3 py-2 text-sm text-[#1d1d1f] outline-none focus:border-emerald-600 focus:bg-white"
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 w-full rounded-full bg-[#1d1d1f] py-3 text-sm font-semibold text-white transition hover:bg-black disabled:opacity-60"
              >
                {submitting ? 'Publishing...' : 'Publish Ride'}
              </button>
            </form>
          </div>
        </div>
      )}

      {legalPage && (
        <LegalModal
          page={legalPage}
          onChangePage={setLegalPage}
          onClose={() => setLegalPage(null)}
        />
      )}

      {showAuthModal && (
        <AuthModal
          onClose={() => setShowAuthModal(false)}
          onOpenLegal={(page) => setLegalPage(page)}
        />
      )}
    </div>
  );
}
