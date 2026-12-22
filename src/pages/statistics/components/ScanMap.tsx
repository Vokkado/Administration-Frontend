import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { IoScanOutline } from 'react-icons/io5';
import { count, number } from '../../../components/panel';
import type { ScanPoint } from '../../../services/statistics.service';

/** Mientras no hay datos: Montevideo y alrededores. */
const CENTER: L.LatLngTuple = [-34.86, -56.12];
const ZOOM = 13;
const CLOSEST = 17;
/** Desde este zoom se distinguen las cuadras: los círculos se agrandan y todos llevan su número. */
const STREETS = 14;
/** Hasta dos cuadras es el mismo lugar: el teléfono no marca siempre el mismo punto. En metros. */
const SAME_PLACE = 200;
const URUGUAY: L.LatLngBoundsLiteral = [[-34.95, -58.4], [-30.3, -53.2]];

/** Junta lo que está a una o dos cuadras. El círculo queda en el centro de sus escaneos. */
function placesOf(points: ScanPoint[]): ScanPoint[] {
  const places: ScanPoint[] = [];
  for (const p of [...points].sort((a, b) => b.n - a.n)) {
    const same = places.find((g) => L.latLng(g).distanceTo(p) <= SAME_PLACE);
    if (!same) { places.push({ ...p }); continue; }
    const n = same.n + p.n;
    same.lat = (same.lat * same.n + p.lat * p.n) / n;
    same.lng = (same.lng * same.n + p.lng * p.n) / n;
    same.n = n;
  }
  return places;
}

/** Alrededor del lugar con más escaneos: ahí se ve el detalle. Lo que queda lejos aparece con "Ver Uruguay". */
function busiest(points: ScanPoint[]): L.LatLngTuple {
  const top = points.reduce((a, b) => (b.n > a.n ? b : a));
  const near = points.filter((p) => Math.abs(p.lat - top.lat) < 0.08 && Math.abs(p.lng - top.lng) < 0.15);
  const scans = near.reduce((n, p) => n + p.n, 0);
  return [near.reduce((n, p) => n + p.lat * p.n, 0) / scans, near.reduce((n, p) => n + p.lng * p.n, 0) / scans];
}

/** Dónde escanean. Con la ruedita o tocando un círculo se acerca. */
export function ScanMap({ points }: { points: ScanPoint[] }) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const placed = useRef(false);

  useEffect(() => {
    const m = L.map(box.current!, { maxZoom: CLOSEST, minZoom: 3, zoomControl: false }).setView(CENTER, ZOOM);
    L.control.zoom({ zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(m);
    m.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m);
    map.current = m;
    const watch = new ResizeObserver(() => m.invalidateSize());
    watch.observe(box.current!);
    return () => { watch.disconnect(); m.remove(); map.current = null; placed.current = false; };
  }, []);

  useEffect(() => {
    const m = map.current!;
    if (points.length && !placed.current) {
      placed.current = true;
      m.setView(busiest(points), ZOOM, { animate: false });
    }
    const layer = L.layerGroup().addTo(m);
    const places = placesOf(points);
    const max = Math.max(1, ...places.map((p) => p.n));
    const draw = () => {
      layer.clearLayers();
      const near = m.getZoom() >= STREETS;
      for (const p of places) {
        const size = Math.round((near ? 26 : 11) + (near ? 18 : 17) * Math.sqrt(p.n / max));
        const label = count(p.n, 'escaneo', 'escaneos');
        L.marker(p, { icon: L.divIcon({ className: 'vk-spot', html: size >= 20 ? number(p.n) : '', iconSize: [size, size] }), alt: label, zIndexOffset: p.n * 10 })
          .bindTooltip(label, { direction: 'top', offset: [0, -size / 2] })
          .on('click', () => m.flyTo(p, Math.max(16, m.getZoom()), { duration: 0.6 }))
          .addTo(layer);
      }
    };
    draw();
    m.on('zoomend', draw);
    return () => { m.off('zoomend', draw); layer.remove(); };
  }, [points]);

  return (
    <div className="vk-map-box">
      <div ref={box} className="vk-map" />
      <button type="button" className="vk-control vk-map-all" onClick={() => map.current!.flyToBounds(URUGUAY, { duration: 0.6 })}>
        <IoScanOutline aria-hidden />Ver Uruguay
      </button>
    </div>
  );
}
