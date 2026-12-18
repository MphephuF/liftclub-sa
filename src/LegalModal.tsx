import React from 'react';
import { X, ShieldCheck, FileText, Lock } from 'lucide-react';

export type LegalPage = 'terms' | 'privacy' | 'safety';

interface LegalModalProps {
  page: LegalPage;
  onChangePage: (page: LegalPage) => void;
  onClose: () => void;
}

export default function LegalModal({ page, onChangePage, onClose }: LegalModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-black/5 px-6 py-4">
          <div className="flex items-center gap-1.5 rounded-full bg-black/5 p-1">
            {(
              [
                ['terms', 'Terms', FileText],
                ['privacy', 'Privacy (POPIA)', Lock],
                ['safety', 'Safety', ShieldCheck],
              ] as [LegalPage, string, React.ElementType][]
            ).map(([key, label, Icon]) => (
              <button
                key={key}
                onClick={() => onChangePage(key)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  page === key
                    ? 'bg-white text-[#1d1d1f] shadow-sm'
                    : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            ))}
          </div>
          <button onClick={onClose} className="rounded-full p-1.5 hover:bg-black/5">
            <X className="h-5 w-5 text-[#6e6e73]" />
          </button>
        </div>

        {/* Body */}
        <div className="overflow-y-auto px-6 py-6 text-sm leading-relaxed text-[#1d1d1f]">
          {page === 'terms' && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight">Terms &amp; Conditions</h2>
              <p className="text-xs text-[#6e6e73]">Last updated: December 2026</p>
              <p>
                LiftClub SA is a peer-to-peer ride-sharing platform that connects drivers with
                empty seats to passengers travelling along similar routes in South Africa. We are
                a technology platform and not a transport operator or e-hailing company.
              </p>
              <h3 className="font-semibold">1. User Responsibilities</h3>
              <p className="text-[#6e6e73]">
                Drivers confirm they hold a valid South African driver&apos;s licence, a
                roadworthy vehicle with up-to-date licence disc, and appropriate insurance.
                Passengers agree to arrive on time at the agreed pickup landmark and behave
                respectfully during the trip.
              </p>
              <h3 className="font-semibold">2. Cost Sharing &amp; Cancellations</h3>
              <p className="text-[#6e6e73]">
                Suggested prices per seat are meant strictly to share fuel and toll expenses.
                Any payment arrangements are settled directly between driver and passenger unless
                otherwise stated. Please cancel bookings early if your plans change.
              </p>
              <h3 className="font-semibold">3. Limitation of Liability</h3>
              <p className="text-[#6e6e73]">
                Users travel at their own discretion. LiftClub SA does not guarantee the
                availability, punctuality, or conduct of individual members, and reserves the
                right to suspend accounts that violate community standards.
              </p>
            </div>
          )}

          {page === 'privacy' && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight">Privacy Policy (POPIA)</h2>
              <p className="text-xs text-[#6e6e73]">Last updated: December 2026</p>
              <p>
                In line with South Africa&apos;s Protection of Personal Information Act (POPIA),
                LiftClub SA collects only the information needed to connect drivers and passengers
                safely.
              </p>
              <h3 className="font-semibold">1. Information We Collect</h3>
              <p className="text-[#6e6e73]">
                Name, email address, WhatsApp number (for posted rides), vehicle details (model,
                colour, registration plate), route/pickup pins, and ride ratings.
              </p>
              <h3 className="font-semibold">2. How We Use It</h3>
              <p className="text-[#6e6e73]">
                Your details are used solely to display lift listings, manage seat bookings,
                enable WhatsApp coordination between matched users, and calculate driver ratings.
                We do not sell your personal information to third parties.
              </p>
              <h3 className="font-semibold">3. Your Rights</h3>
              <p className="text-[#6e6e73]">
                You may delete your posted rides or cancel bookings at any time, and you may
                request access to or deletion of your account data via our support contact.
              </p>
            </div>
          )}

          {page === 'safety' && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold tracking-tight">Community Safety Guidelines</h2>
              <ul className="list-disc space-y-2 pl-5 text-[#6e6e73]">
                <li>
                  <strong className="text-[#1d1d1f]">Verify the vehicle:</strong> Always match the
                  car colour, model, and number plate listed on LiftClub SA before getting in.
                </li>
                <li>
                  <strong className="text-[#1d1d1f]">Use Safety Share:</strong> Tap the share
                  icon on any booked ride to send driver details and the pickup pin to family or a
                  friend on WhatsApp.
                </li>
                <li>
                  <strong className="text-[#1d1d1f]">Meet in public places:</strong> Choose
                  well-lit, busy landmarks such as Gautrain stations, malls, or main taxi ranks.
                </li>
                <li>
                  <strong className="text-[#1d1d1f]">Rate honestly:</strong> Leave a 1–5 star
                  rating after your trip to help keep the LiftClub SA community trustworthy.
                </li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}