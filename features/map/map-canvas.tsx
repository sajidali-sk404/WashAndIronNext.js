"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef } from "react";
import { type Area, type Point, roundPoint, tileUrl } from "./config";

/** The pin stays in the middle and the map moves under it, so a finger never hides the place. */
export default function MapCanvas({ start, target, areas, label, zoomIn, zoomOut, onMove }: {
  start: Point; /** A new object moves the map there. */ target: Point | null; areas: Area[];
  label: string; zoomIn: string; zoomOut: string; onMove: (point: Point) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const move = useRef(onMove);
  const first = useRef({ start, areas, zoomIn, zoomOut });
  useEffect(() => { move.current = onMove; }, [onMove]);

  useEffect(() => {
    const { start, areas, zoomIn, zoomOut } = first.current;
    const made = L.map(box.current!, { zoomControl: false }).setView([start.latitude, start.longitude], 14);
    made.attributionControl.setPrefix(false);
    L.control.zoom({ zoomInTitle: zoomIn, zoomOutTitle: zoomOut }).addTo(made);
    L.tileLayer(tileUrl, {
      maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(made);
    for (const area of areas) {
      L.circle([area.latitude, area.longitude], { radius: area.radius, className: "served-area", interactive: false }).addTo(made);
    }
    made.on("moveend", () => {
      const centre = made.getCenter();
      move.current(roundPoint(centre.lat, centre.lng));
    });
    map.current = made;
    return () => { made.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    if (target) map.current?.setView([target.latitude, target.longitude], 17);
  }, [target]);

  return (
    <div dir="ltr" className="relative isolate h-80 overflow-hidden rounded-3xl bg-line sm:h-96">
      <div ref={box} role="application" aria-label={label} className="absolute inset-0" />
      <svg viewBox="0 0 32 42" aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 z-[1000] h-12 -translate-x-1/2 -translate-y-full drop-shadow-lg">
        <path d="M16 41C10 32 2 25 2 16a14 14 0 0 1 28 0c0 9-8 16-14 25Z" fill="var(--color-blue)" stroke="#fff" strokeWidth="2" />
        <circle cx="16" cy="16" r="5.5" fill="var(--color-lime)" />
      </svg>
    </div>
  );
}
