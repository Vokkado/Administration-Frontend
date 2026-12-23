/** Nombre de cada pantalla de la app. La app manda la ruta: "(tabs)/history/detail". */
const SCREENS: Record<string, string> = {
  '(tabs)/scanner': 'Escáner', '(tabs)/history': 'Historial', '(tabs)/history/detail': 'Un análisis del historial',
  '(tabs)/purchases': 'Carrito', '(tabs)/purchases/detail': 'Detalle de una compra', '(tabs)/purchases/list': 'Lista de compras',
  '(tabs)/purchases/statistics': 'Estadísticas de compras',
  '(tabs)/profile': 'Perfil', '(tabs)/profile/achievements': 'Insignias', '(tabs)/profile/recommendations': 'Recomendaciones',
  '(tabs)/profile/edit': 'Editar perfil', '(tabs)/profile/edit/profile': 'Datos personales', '(tabs)/profile/edit/field': 'Datos personales',
  '(tabs)/profile/edit/favourite-products': 'Favoritos', '(tabs)/profile/edit/goals': 'Metas',
  '(tabs)/profile/edit/allergies': 'Restricciones', '(tabs)/profile/edit/health-conditions': 'Restricciones', '(tabs)/profile/edit/voluntary-restrictions': 'Restricciones',
  '(search)/product-finder': 'Buscador', '(analysis)/product-analysis': 'Análisis de un producto', '(analysis)/product-labeling': 'Etiquetado',
  '(analysis)/product-not-found': 'Producto no encontrado', '(analysis)/needs-photos': 'Faltan fotos', '(analysis)/invalid-product-photos': 'Fotos que no sirven',
  '(analysis)/score-explanation': 'Por qué ese puntaje', '(analysis)/score-photo': 'Foto para el puntaje',
  '(analysis)/compare-pick': 'Elegir con qué comparar', '(analysis)/product-compare': 'Comparación', '(admin)/photo-scanner': 'Escáner admin',
  settings: 'Ajustes', 'settings/accessibility': 'Accesibilidad', 'settings/country': 'País', 'settings/notifications': 'Notificaciones',
  'settings/sessions': 'Sesiones', 'settings/change-password': 'Cambiar contraseña', 'settings/faqs': 'Preguntas frecuentes',
  'settings/nutritionist': 'Nutricionista', 'settings/nutritionist-detail': 'Nutricionista', 'settings/book-appointment': 'Pedir consulta',
  'settings/help-and-reports/my-reports': 'Mis reportes', 'settings/help-and-reports/request-delete-account': 'Eliminar la cuenta',
  'settings/information/privacy-policy': 'Política de privacidad', 'settings/information/terms-and-conditions': 'Términos y condiciones',
  'settings/information/how-it-works': 'Cómo funciona', 'settings/information/about-us': 'Quiénes somos', 'settings/information/contact-us': 'Contacto',
};
const GROUPS: [start: string, name: string][] = [
  ['(analysis)/add-product', 'Cargar un producto'], ['settings/help-and-reports', 'Ayuda y reportes'], ['settings/information', 'Información'],
];

/** "index" es la pantalla principal de su carpeta. */
const clean = (route: string) => route.replace(/\/index$/, '');
export function screenName(route: string): string {
  const path = clean(route);
  return SCREENS[path] ?? GROUPS.find(([start]) => path.startsWith(start))?.[1] ?? path;
}

/** Al entrar a estas ya queda anotada la acción ("Escaneó", "Comparó…"): en la línea de tiempo sobran. */
const TOLD = ['(analysis)/product-analysis', '(tabs)/history/detail', '(tabs)/profile/achievements', '(analysis)/score-explanation', '(analysis)/product-compare'];
export const isTold = (route: string) => TOLD.includes(clean(route));

/** Suma las rutas que se llaman igual. */
export function byName(screens: { screen: string; times: number }[]): { label: string; value: number }[] {
  const sum = new Map<string, number>();
  for (const { screen, times } of screens) sum.set(screenName(screen), (sum.get(screenName(screen)) ?? 0) + times);
  return [...sum].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}
