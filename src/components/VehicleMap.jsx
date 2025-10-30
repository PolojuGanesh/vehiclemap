import React, { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import routeData from "../data/dummy-route.json";
import "./VehicleMap.css";

// Using an external icon URL to avoid default-icon webpack path problems
const vehicleIcon = new L.Icon({
  iconUrl: "https://cdn-icons-png.flaticon.com/512/854/854894.png",
  iconSize: [36, 36],
  iconAnchor: [18, 18]
});

function FlyToMarker({ position }) {
  // center map on vehicle when it moves
  const map = useMap();
  useEffect(() => {
    if (position) {
      // smooth pan - only small moves recommended
      map.panTo(position, { animate: true });
    }
  }, [position, map]);
  return null;
}

export default function VehicleMap() {
  const [idx, setIdx] = useState(0); // current index into routeData
  const [isPlaying, setIsPlaying] = useState(true);
  const [playedRoute, setPlayedRoute] = useState([]);
  const intervalRef = useRef(null);

  // if no route points, render fallback
  const route = Array.isArray(routeData) ? routeData : [];

  // Start/stop interval
  useEffect(() => {
    clearInterval(intervalRef.current);
    if (!isPlaying) return;

    intervalRef.current = setInterval(() => {
      setIdx((prev) => {
        if (prev >= route.length - 1) {
          clearInterval(intervalRef.current);
          return prev;
        }
        return prev + 1;
      });
    }, 1000); // advance every 1s

    return () => clearInterval(intervalRef.current);
  }, [isPlaying, route.length]);

  // update playedRoute whenever index changes
  useEffect(() => {
    setPlayedRoute(route.slice(0, idx + 1));
  }, [idx, route]);

  // initial center fallback
  const center = route.length > 0 ? [route[0].latitude, route[0].longitude] : [0, 0];

  const currentPosition =
    route.length > 0 ? [route[Math.max(0, idx)].latitude, route[Math.max(0, idx)].longitude] : null;

  const handleRestart = () => {
    setIdx(0);
    setPlayedRoute([]);
    setIsPlaying(true);
  };

  // cleanup on unmount
  useEffect(() => () => clearInterval(intervalRef.current), []);

  return (
    <div className="map-wrap">
      <MapContainer center={center} zoom={16} className="leaflet-map" scrollWheelZoom={true}>
        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {currentPosition && <Marker position={currentPosition} icon={vehicleIcon} />}
        {playedRoute.length > 0 && (
          <Polyline positions={playedRoute.map((p) => [p.latitude, p.longitude])} />
        )}
        {currentPosition && <FlyToMarker position={currentPosition} />}
      </MapContainer>

      <div className="controls">
        <div className="buttons">
          <button onClick={() => setIsPlaying((p) => !p)}>{isPlaying ? "Pause" : "Play"}</button>
          <button onClick={handleRestart}>Restart</button>
        </div>

        <div className="info">
          <div><strong>Index:</strong> {idx}</div>
          {currentPosition ? (
            <>
              <div><strong>Lat:</strong> {currentPosition[0].toFixed(6)}</div>
              <div><strong>Lng:</strong> {currentPosition[1].toFixed(6)}</div>
              {route[idx] && route[idx].timestamp && (
                <div><strong>Time:</strong> {new Date(route[idx].timestamp).toLocaleTimeString()}</div>
              )}
            </>
          ) : (
            <div>No route data</div>
          )}
        </div>
      </div>
    </div>
  );
}
