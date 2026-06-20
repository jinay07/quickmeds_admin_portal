"use client";
import React from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix default icon issues with Next.js/Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom icons using Lucide equivalents in HTML
const createCustomIcon = (color: string, label: string) => L.divIcon({
  className: 'custom-leaflet-icon',
  html: `<div style="background-color: ${color}; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3); display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; font-size: 10px;">${label}</div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12]
});

const PharmacyIcon = createCustomIcon('#10b981', 'P'); // Green
const CustomerIcon = createCustomIcon('#3b82f6', 'C'); // Blue
const PartnerIcon = createCustomIcon('#f59e0b', 'R'); // Orange/Rider

interface LocationProps {
  lat: number;
  lng: number;
}

interface LiveTrackingMapProps {
  customerLocation?: LocationProps;
  pharmacyLocation?: LocationProps;
  partnerLocation?: LocationProps;
}

export default function LiveTrackingMap({ customerLocation, pharmacyLocation, partnerLocation }: LiveTrackingMapProps) {
  // Determine center. Priority: Partner -> Customer -> Pharmacy -> Default (India)
  const centerLocation = partnerLocation || customerLocation || pharmacyLocation || { lat: 20.5937, lng: 78.9629 };
  const zoom = (customerLocation || pharmacyLocation) ? 13 : 4;

  const positions: [number, number][] = [];
  if (pharmacyLocation) positions.push([pharmacyLocation.lat, pharmacyLocation.lng]);
  if (customerLocation) positions.push([customerLocation.lat, customerLocation.lng]);

  return (
    <div style={{ height: '300px', width: '100%', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--color-border)', marginTop: '16px' }}>
      <MapContainer center={[centerLocation.lat, centerLocation.lng]} zoom={zoom} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        {pharmacyLocation && (
          <Marker position={[pharmacyLocation.lat, pharmacyLocation.lng]} icon={PharmacyIcon}>
            <Popup>Pharmacy Location</Popup>
          </Marker>
        )}
        
        {customerLocation && (
          <Marker position={[customerLocation.lat, customerLocation.lng]} icon={CustomerIcon}>
            <Popup>Customer Location</Popup>
          </Marker>
        )}

        {partnerLocation && (
          <Marker position={[partnerLocation.lat, partnerLocation.lng]} icon={PartnerIcon}>
            <Popup>Delivery Partner (Live)</Popup>
          </Marker>
        )}

        {positions.length === 2 && (
          <Polyline positions={positions} color="#94a3b8" dashArray="5, 10" />
        )}
      </MapContainer>
    </div>
  );
}
