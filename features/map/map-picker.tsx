"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { Button, inputClass, Notice } from "@/components/ui";
import { useAction } from "@/components/use-action";
import type { Dictionary } from "@/lib/dictionary";
import { errorText } from "@/lib/errors";
import type { Locale } from "@/lib/i18n";
import { type Place, searchPlaces } from "./actions";
import { type Area, type Point, riyadh, roundPoint } from "./config";

const MapCanvas = dynamic(() => import("./map-canvas"), {
  ssr: false, loading: () => <div className="h-80 animate-pulse rounded-3xl bg-line sm:h-96" />,
});

/** Search, use my location, or drag the map. `onChange` runs only after the person has chosen a place. */
export function MapPicker({ lang, areas, value, onChange, t }: {
  lang: Locale; areas: Area[]; value: Point | null; onChange: (point: Point) => void;
  t: { map: Dictionary["map"]; errors: Dictionary["errors"] };
}) {
  const [start] = useState(value ?? areas[0] ?? riyadh);
  const [centre, setCentre] = useState<Point>(start);
  const [target, setTarget] = useState<Point | null>(null);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<Place[] | null>(null);
  const [locating, setLocating] = useState(false);
  const { pending, code, run, setCode } = useAction();
  const { map } = t;

  const go = (point: Point) => {
    setTarget({ ...point });
    setCentre(point);
    onChange(point);
  };
  const search = async () => {
    const result = await run(() => searchPlaces(query, lang, centre));
    setFound(result.ok ? result.data : null);
  };
  const locate = () => {
    setCode(null);
    if (!navigator.geolocation) return setCode("location_failed");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => { setLocating(false); go(roundPoint(coords.latitude, coords.longitude)); },
      (error) => { setLocating(false); setCode(error.code === error.PERMISSION_DENIED ? "location_denied" : "location_failed"); },
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
    );
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <input type="search" aria-label={map.search} placeholder={map.searchHint} maxLength={120} enterKeyHint="search" className={`${inputClass} min-w-0 flex-1`}
          value={query} onChange={(e) => { setQuery(e.target.value); setFound(null); }}
          // Not a form of its own, because it can sit inside one.
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void search(); } }} />
        <Button look="outline" disabled={pending} onClick={search}>{map.find}</Button>
      </div>
      {found && (found.length === 0 ? <p role="status" className="text-muted">{map.nothing}</p> : (
        <ul aria-label={map.results} className="divide-y divide-line overflow-hidden rounded-2xl border-[1.5px] border-line bg-white">
          {found.map((place) => (
            <li key={`${place.latitude},${place.longitude},${place.title}`}>
              <button type="button" className="block min-h-12 w-full px-4 py-2 text-start hover:bg-sky" onClick={() => { go(place); setFound(null); setQuery(place.title); }}>
                <strong className="block">{place.title}</strong>
                <span className="text-sm text-muted">{place.subtitle}</span>
              </button>
            </li>
          ))}
        </ul>
      ))}
      {code && <Notice tone="error">{errorText(code, t.errors)}</Notice>}
      <MapCanvas start={start} target={target} areas={areas} label={map.label} zoomIn={map.zoomIn} zoomOut={map.zoomOut}
        onMove={(point) => { setCentre(point); onChange(point); }} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">{map.drag}</p>
        <Button look="quiet" disabled={locating} onClick={locate}>{locating ? map.locating : map.mine}</Button>
      </div>
    </div>
  );
}
