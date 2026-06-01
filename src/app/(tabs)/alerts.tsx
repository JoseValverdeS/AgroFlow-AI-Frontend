// Tab Alertas. La implementación canónica vive en `alerts/index.tsx` para
// que la misma pantalla funcione desde el tab y como destino push/deep-link
// (`/alerts`). Hoy no hay flujo externo que la abra como push, pero se
// mantiene el patrón para uniformidad con dashboard, farms y settings.
export { default } from '../alerts';
