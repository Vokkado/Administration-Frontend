export const PERMISSION_TEXT: Record<string, string> = { granted: 'Activado', denied: 'Lo negó', undetermined: 'No contestó' };
export const platformName = (p: string) => (p === 'ios' ? 'iPhone' : 'Android');
/** Estado de un aviso para una persona. "No se sabe": su versión de la app todavía no avisa cuando lo toca. */
export const PUSH_STATUS: Record<string, string> = {
  opened: 'Entró', ignored: 'No entró', unknown: 'No se sabe', failed: 'Falló el envío', noPhone: 'Sin notificaciones', notSent: 'No le llegó',
};
