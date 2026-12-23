/** Cómo se dice cada cosa del portal. Los códigos son los del historial de auditoría y los nombres de pantalla de la web. */
const FEATURES: Record<string, string> = {
  PATIENT: 'Ficha del paciente', CONSULTATION: 'Consultas', ASSESSMENT_SECTION: 'Evaluación', ANTHROPOMETRY: 'Antropometría', BIOCHEM_LAB: 'Laboratorio',
  NUTRITION_DIAGNOSIS: 'Diagnósticos', NUTRITION_GOAL: 'Objetivos', PRESCRIPTION: 'Plan alimentario', DELIVERY: 'Entregas al paciente',
  MONITORING_REVIEW: 'Monitoreo', CORRECTION_NOTE: 'Notas de corrección', REFERRAL: 'Derivaciones', CLINICAL_RECORD: 'Historia clínica',
  APPOINTMENT: 'Turnos', APPOINTMENT_TYPE: 'Tipos de turno', AVAILABILITY_BLOCK: 'Horarios de atención', SCHEDULE_EXCEPTION: 'Excepciones de agenda',
  WAITLIST_ENTRY: 'Lista de espera', PROFESSIONAL_LOCATION: 'Lugares de atención',
  PATIENT_INVITATION: 'Invitaciones a la app', PATIENT_LINK: 'Vínculo con la app', PATIENT_APP_ACCOUNT: 'Cuentas de la app para pacientes',
  PATIENT_PRODUCT_RECOMMENDATION: 'Productos recomendados', PATIENT_RESTRICTION: 'Restricciones del paciente', PATIENT_PROFILE_PROPOSAL: 'Cambios de perfil propuestos',
  PATIENT_DOCUMENT: 'Documentos', PATIENT_CONSENT: 'Consentimientos', PATIENT_CONTACT: 'Contactos con el paciente', EMERGENCY_CONTACT: 'Contactos de emergencia',
  HEALTH_INSURANCE: 'Cobertura de salud', INTAKE_FORM: 'Formularios', INTAKE_RESPONSE: 'Respuestas de formularios', RESOURCE: 'Recursos',
  MESSAGE_TEMPLATE: 'Plantillas de mensajes', EXCHANGE_TEMPLATE: 'Plantillas de intercambio', PLAN_TEMPLATE: 'Plantillas de plan', PROFESSIONAL_FOOD: 'Alimentos propios',
  PROFESSIONAL_BRANDING: 'Datos para documentos', PROFESSIONAL_PREFERENCES: 'Preferencias', PROFESSIONAL_PROFILE: 'Perfil profesional',
};
const plain = (code: string) => { const text = code.toLowerCase().replace(/[_-]/g, ' '); return text.charAt(0).toUpperCase() + text.slice(1); };
export const featureName = (code: string) => FEATURES[code] ?? plain(code);

const ACTIONS: Record<string, string> = {
  CREATED: 'Cargó', UPDATED: 'Cambió', DELETED: 'Borró', CANCELLED: 'Canceló', RESCHEDULED: 'Reprogramó', STARTED: 'Empezó', COMPLETED: 'Cerró',
  PHASE_CHANGED: 'Cambió de paso', ACTIVATED: 'Activó', DEACTIVATED: 'Dio de baja', RESOLVED: 'Resolvió', REOPENED: 'Reabrió', REVOKED: 'Anuló',
  GENERATED: 'Generó', IMPORTED: 'Importó', LINKED: 'Vinculó', UNLINKED: 'Desvinculó', CONVERTED: 'Pasó a turno',
};
/** Las que más se repiten, dichas enteras. */
const SENTENCES: Record<string, string> = {
  'CONSULTATION:CREATED': 'Abrió una consulta', 'CONSULTATION:STARTED': 'Empezó una consulta', 'CONSULTATION:COMPLETED': 'Cerró una consulta',
  'CONSULTATION:PHASE_CHANGED': 'Cambió de paso en la consulta', 'CONSULTATION:UPDATED': 'Cambió datos de la consulta',
  'PATIENT:CREATED': 'Agregó un paciente', 'PATIENT:UPDATED': 'Cambió la ficha de un paciente', 'PATIENT:IMPORTED': 'Importó pacientes',
  'PATIENT:DEACTIVATED': 'Dio de baja a un paciente', 'PATIENT:DELETED': 'Eliminó un paciente',
  'APPOINTMENT:CREATED': 'Agendó un turno', 'APPOINTMENT:UPDATED': 'Cambió un turno', 'APPOINTMENT:CANCELLED': 'Canceló un turno', 'APPOINTMENT:RESCHEDULED': 'Reprogramó un turno',
  'PATIENT_INVITATION:GENERATED': 'Invitó a un paciente a la app', 'PATIENT_LINK:LINKED': 'Vinculó a un paciente con la app',
  'PATIENT_PRODUCT_RECOMMENDATION:CREATED': 'Recomendó un producto', 'PRESCRIPTION:ACTIVATED': 'Activó un plan alimentario',
  'DELIVERY:PLAN': 'Entregó un plan', 'DELIVERY:SUMMARY': 'Entregó un resumen', 'DELIVERY:EVOLUTION': 'Entregó una evolución',
};
export const whatDid = (feature: string, action: string | null) => SENTENCES[`${feature}:${action}`] ?? `${ACTIONS[action ?? ''] ?? 'Usó'}: ${featureName(feature).toLowerCase()}`;

const SCREENS: Record<string, string> = {
  inicio: 'Inicio', ingresar: 'Iniciar sesión', registro: 'Registro', 'registro/codigo': 'Código del email', 'registro/plan': 'Elegir el plan', verificacion: 'Datos de la matrícula',
  pacientes: 'Lista de pacientes', 'pacientes/ficha': 'Ficha de un paciente', consulta: 'Consulta', 'consulta/evaluacion': 'Consulta: evaluación',
  'consulta/diagnostico': 'Consulta: diagnóstico', 'consulta/intervencion': 'Consulta: intervención', 'consulta/monitoreo': 'Consulta: monitoreo',
  agenda: 'Agenda', historial: 'Historial', estadisticas: 'Estadísticas', mensajes: 'Mensajes', 'mensajes/plantillas': 'Plantillas de mensajes',
  recursos: 'Recursos', 'recursos/textos': 'Recursos: textos', 'recursos/archivos': 'Recursos: archivos', 'recursos/links': 'Recursos: links',
  'recursos/nuevo': 'Recurso nuevo', 'recursos/editar': 'Editar un recurso', 'formularios/editar': 'Editar un formulario',
  'imprimir/plan': 'Imprimir el plan', 'imprimir/resumen': 'Imprimir el resumen', 'imprimir/evolucion': 'Imprimir la evolución',
  'plan/contratar': 'Pago de un plan', 'plan/subir': 'Cambio de plan', 'publico/formulario': 'Formulario que completa el paciente', 'publico/recurso': 'Recurso que abre el paciente',
  configuracion: 'Configuración', 'configuracion/tipos-turno': 'Configuración: tipos de turno', 'configuracion/plantillas-plan': 'Configuración: plantillas de plan',
};
export function screenName(screen: string): string {
  const [section, part] = screen.split('/');
  return SCREENS[screen] ?? (part ? `${SCREENS[section] ?? plain(section)}: ${plain(part).toLowerCase()}` : plain(section));
}

export const PHASES: Record<string, string> = { ASSESSMENT: 'Evaluación', DIAGNOSIS: 'Diagnóstico', INTERVENTION: 'Intervención', MONITORING: 'Monitoreo' };
export const LICENSE: Record<string, string> = { approved: 'Matrícula verificada', pending: 'Matrícula sin revisar', rejected: 'Matrícula rechazada' };
export const DEVICES: Record<string, string> = { phone: 'Teléfono', tablet: 'Tablet', computer: 'Computadora' };

/** Con menos casos que estos, decir qué es "lo normal" engaña: sale de una o dos consultas. */
export const ENOUGH = 5;
