import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { count } from '../../../components/panel';
import type { ScanPoint } from '../../../services/statistics.service';

/** Montevideo y alrededores: de ahí son casi todos los escaneos. */
const CENTER: L.LatLngTuple = [-34.55, -56.2];
const ZOOM = 8;

/** Un círculo por lugar: cuantos más escaneos, más grande. */
export function ScanMap({ points }: { points: ScanPoint[] }) {
  const box = useRef<HTMLDivElement>(null);
  const layer = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    const map = L.map(box.current!, { scrollWheelZoom: false }).setView(CENTER, ZOOM);
    map.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 19,
    }).addTo(map);
    layer.current = L.layerGroup().addTo(map);
    const watch = new ResizeObserver(() => map.invalidateSize());
    watch.observe(box.current!);
    return () => { watch.disconnect(); map.remove(); };
  }, []);

  useEffect(() => {
    layer.current!.clearLayers();
    const max = Math.max(1, ...points.map((p) => p.n));
    // Los grandes abajo, para que no tapen a los chicos.
    for (const p of [...points].sort((a, b) => b.n - a.n)) {
      L.circleMarker([p.lat, p.lng], { radius: 7 + 24 * Math.sqrt(p.n / max), color: '#FCFCFC', weight: 2, fillColor: '#22521D', fillOpacity: 0.72 })
        .bindTooltip(count(p.n, 'escaneo', 'escaneos')).addTo(layer.current!);
    }
  }, [points]);

  return <div ref={box} className="vk-map" />;
}
