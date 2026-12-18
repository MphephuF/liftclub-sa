import { useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';

// Fix default Leaflet marker icon paths in Vite
const markerIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

interface MapPickerProps {
  lat?: number | null;
  lng?: number | null;
  onSelect?: (lat: number, lng: number) => void;
  readOnly?: boolean;
  height?: string;
}

function LocationClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function MapPicker({
  lat,
  lng,
  onSelect,
  readOnly = false,
  height = '220px',
}: MapPickerProps) {
  // Default center: Gauteng (Pretoria / Johannesburg corridor)
  const initialLat = lat ?? -25.95;
  const initialLng = lng ?? 28.12;
  const [position, setPosition] = useState<[number, number] | null>(
    lat && lng ? [lat, lng] : null
  );

  const handlePick = (pickedLat: number, pickedLng: number) => {
    if (readOnly) return;
    setPosition([pickedLat, pickedLng]);
    onSelect?.(pickedLat, pickedLng);
  };

  return (
    <div
      className="overflow-hidden rounded-2xl border border-black/10 bg-[#f5f5f7]"
      style={{ height }}
    >
      <MapContainer
        center={position ?? [initialLat, initialLng]}
        zoom={position ? 13 : 9}
        scrollWheelZoom={false}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {!readOnly && <LocationClickHandler onPick={handlePick} />}
        {position && <Marker position={position} icon={markerIcon} />}
      </MapContainer>
    </div>
  );
}