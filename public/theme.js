// Antes de pintar nada: si eligió el modo oscuro, que no se vea un destello blanco. Ver src/theme/useTheme.ts.
try {
  if (localStorage.getItem('panel.theme') === 'dark') document.documentElement.dataset.theme = 'dark';
} catch (e) {
  // Sin almacenamiento: queda el modo claro.
}
