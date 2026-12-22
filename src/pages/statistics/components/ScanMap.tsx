import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { IoScanOutline } from 'react-icons/io5';
import { count, number } from '../../../components/panel';
import type { ScanPoint } from '../../../services/statistics.service';

/** Mientras no hay datos: Montevideo y alrededores. */
const CENTER: L.LatLngTuple = [-34.86, -56.12];
const ZOOM = 11;
/** Las ubicaciones vienen redondeadas a 1 km: más cerca el círculo parecería señalar una casa. */
const CLOSEST = 15;
/** A menos de estos píxeles, dos lugares van en el mismo círculo. */
const APART = 72;
const URUGUAY: L.LatLngBoundsLiteral = [[-34.95, -58.4], [-30.3, -53.2]];

interface Group { at: L.Point; n: number; points: ScanPoint[] }

/** Junta los lugares que en pantalla quedarían encimados. El círculo queda en el centro de sus escaneos. */
function groupUp(map: L.Map, points: ScanPoint[]): Group[] {
  const groups: Group[] = [];
  for (const p of [...points].sort((a, b) => b.n - a.n)) {
    const at = map.project([p.lat, p.lng]);
    const near = groups.find((g) => g.at.distanceTo(at) < APART);
    if (!near) { groups.push({ at, n: p.n, points: [p] }); continue; }
    near.at = near.at.multiplyBy(near.n).add(at.multiplyBy(p.n)).divideBy(near.n + p.n);
    near.n += p.n;
    near.points.push(p);
  }
  return groups;
}

const boundsOf = (points: ScanPoint[]) => L.latLngBounds(points.map((p) => [p.lat, p.lng]));

/** Alrededor del lugar con más escaneos: ahí se ve el detalle. Lo que queda lejos aparece con "Ver Uruguay". */
function busiest(points: ScanPoint[]) {
  const top = points.reduce((a, b) => (b.n > a.n ? b : a));
  return boundsOf(points.filter((p) => Math.abs(p.lat - top.lat) < 0.15 && Math.abs(p.lng - top.lng) < 0.3));
}

/** Dónde escanean. Con la ruedita o tocando un círculo se acerca, y los círculos se van separando. */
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
      m.fitBounds(busiest(points), { padding: [36, 36], maxZoom: 13, animate: false });
    }
    const layer = L.layerGroup().addTo(m);
    const draw = () => {
      layer.clearLayers();
      const groups = groupUp(m, points);
      const max = Math.max(1, ...groups.map((g) => g.n));
      for (const g of groups) {
        const size = Math.round(26 + 18 * Math.sqrt(g.n / max));
        const label = count(g.n, 'escaneo', 'escaneos');
        L.marker(m.unproject(g.at), { icon: L.divIcon({ className: 'vk-spot', html: number(g.n), iconSize: [size, size] }), title: '', alt: label, zIndexOffset: g.n })
          .bindTooltip(label, { direction: 'top', offset: [0, -size / 2] })
          .on('click', () => {
            if (g.points.length > 1) m.flyToBounds(boundsOf(g.points), { padding: [60, 60], maxZoom: Math.max(14, m.getZoom()), duration: 0.5 });
            else m.flyTo(m.unproject(g.at), Math.max(14, m.getZoom()), { duration: 0.5 });
          })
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
