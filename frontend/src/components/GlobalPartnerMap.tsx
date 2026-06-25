"use client";
import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Create custom icons
const createPartnerIcon = () => new L.Icon({
  iconUrl: '/partner-pin.png', // Fallback to generic if we don't have this
  iconRetinaUrl: '/partner-pin.png',
  iconSize: [32, 32],
  iconAnchor: [16, 32],
  popupAnchor: [0, -32],
});

// A fallback icon if the partner-pin image is missing
const defaultIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

function MapBoundsFitter({ markers }: { markers: any[] }) {
  const map = useMap();
  useEffect(() => {
    if (markers.length > 0) {
      const bounds = L.latLngBounds(markers.map(m => [m.lat, m.lng]));
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 14 });
    }
  }, [markers, map]);
  return null;
}

export default function GlobalPartnerMap({ partners }: { partners: any[] }) {
  const [validMarkers, setValidMarkers] = useState<any[]>([]);

  useEffect(() => {
    const markers = partners
      .filter(p => p.location && typeof p.location.latitude === 'number' && typeof p.location.longitude === 'number')
      .map(p => ({
        id: p.id,
        name: p.name,
        vehicle: p.vehicleType || 'Unknown',
        lat: p.location.latitude,
        lng: p.location.longitude,
      }));
    setValidMarkers(markers);
  }, [partners]);

  // Default center (India generally)
  const defaultCenter: [number, number] = [20.5937, 78.9629];
  const defaultZoom = 5;

  return (
    <MapContainer 
      center={validMarkers.length > 0 ? [validMarkers[0].lat, validMarkers[0].lng] : defaultCenter} 
      zoom={defaultZoom} 
      style={{ height: '100%', width: '100%', zIndex: 0 }}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      />
      
      {validMarkers.length > 0 && <MapBoundsFitter markers={validMarkers} />}

      {validMarkers.map((marker) => (
        <Marker 
          key={marker.id} 
          position={[marker.lat, marker.lng]}
          icon={defaultIcon}
        >
          <Popup>
            <div style={{ padding: '4px' }}>
              <strong style={{ display: 'block', fontSize: '14px', marginBottom: '4px' }}>{marker.name}</strong>
              <div style={{ color: '#64748b', fontSize: '12px' }}>ID: {marker.id}</div>
              <div style={{ color: '#64748b', fontSize: '12px' }}>Vehicle: {marker.vehicle}</div>
              <div style={{ marginTop: '8px', color: '#10b981', fontWeight: 600, fontSize: '12px' }}>● Online</div>
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
