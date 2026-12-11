// UID del administrador (el único que aprueba cuentas). Mientras esté vacío, el control de acceso
// está desactivado y el perfil muestra tu ID para poder copiarlo aquí y en firestore.rules.
export const ADMIN_UID = ''
export const gateEnabled = ADMIN_UID !== ''
