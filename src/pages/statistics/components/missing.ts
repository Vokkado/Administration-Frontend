import type { MissingReport } from '../../../services/appMetrics.service';

/** Código que imprime la balanza del súper (EAN-13 que empieza con 2): cambia en cada compra y no se puede cargar. */
const FROM_SCALE = /^2\d{12}$/;

export function splitMissing({ barcodes, searches }: MissingReport) {
  const absent = barcodes.filter((b) => !b.productId);
  return {
    missing: absent.filter((b) => !FROM_SCALE.test(b.barcode)),
    scale: absent.filter((b) => FROM_SCALE.test(b.barcode)),
    loaded: barcodes.filter((b) => b.productId),
    noMatch: searches.filter((s) => s.exact === 0),
  };
}
export type Pending = ReturnType<typeof splitMissing>;
