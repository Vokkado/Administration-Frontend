/** Textos compartidos de las pantallas de autenticación. */

/** Las cuentas de Google o Apple no tienen contraseña. Google entra a la cuenta que tenga el mismo email. */
export const FEDERATED_ACCOUNT_MESSAGE =
  'Esta cuenta se creó con Google o Apple y no tiene contraseña. Entrá desde el inicio de sesión con "Continuar con Google", usando este mismo email.';

/** La identidad existe en Cognito (registro anterior) con otra contraseña. */
export const EXISTING_COGNITO_ACCOUNT_MESSAGE =
  'Ya existe una cuenta con este email de un registro anterior, y la contraseña que ingresaste no coincide. Iniciá sesión con esa contraseña o recuperala, y después vas a poder solicitar acceso.';

export const EXISTING_ACCOUNT_MESSAGE =
  'Este email ya tiene una cuenta en Vokkado. Iniciá sesión con tu contraseña de la app y vas a poder solicitar acceso desde ahí.';
