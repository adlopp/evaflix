// UID del administrador (el único que aprueba cuentas). Mientras esté vacío, el control de acceso
// está desactivado y el perfil muestra tu ID para poder copiarlo aquí y en firestore.rules.
export const ADMIN_UID: string = 'oQgoQvxQ33di7LIJd5hhcYshIWr2'
export const gateEnabled = ADMIN_UID !== ''
