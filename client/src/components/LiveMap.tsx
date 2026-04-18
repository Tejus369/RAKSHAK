import { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";

// Fix Leaflet's default icon path issues in React
import iconUrl from "leaflet/dist/images/marker-icon.png";
import iconRetinaUrl from "leaflet/dist/images/marker-icon-2x.png";
import shadowUrl from "leaflet/dist/images/marker-shadow.png";

const DefaultIcon = L.icon({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

// Helper component to dynamically fly the map to new coordinates
function MapController({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo([lat, lng], map.getZoom(), { animate: true, duration: 1.5 });
  }, [lat, lng, map]);
  return null;
}

interface Props {
  latitude: number | null;
  longitude: number | null;
}

export function LiveMap({ latitude, longitude }: Props) {
  if (!latitude || !longitude) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-midnight/50 border border-white/5 rounded-lg">
        <div className="flex flex-col items-center gap-2">
          <span className="h-4 w-4 rounded-full border-2 border-cyan border-t-transparent animate-spin" />
          <p className="text-[0.6rem] text-muted tracking-widest uppercase">Waiting for GPS lock...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full rounded-lg overflow-hidden border border-white/5 relative z-0">
      <MapContainer
        center={[latitude, longitude]}
        zoom={16}
        scrollWheelZoom={false}
        style={{ height: "100%", width: "100%", zIndex: 0 }}
      >
        {/* Dark-themed OpenStreetMap tiles via Carto */}
        <TileLayer
          attribution='&copy; <a href="https://carto.com/">Carto</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        <MapController lat={latitude} lng={longitude} />
        <Marker position={[latitude, longitude]}>
          <Popup>
            <div className="text-[0.65rem] font-bold text-midnight tracking-widest text-center">
              LIVE LOCATION
              <br />
              <span className="font-normal">{latitude.toFixed(4)}N, {longitude.toFixed(4)}E</span>
            </div>
          </Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}
