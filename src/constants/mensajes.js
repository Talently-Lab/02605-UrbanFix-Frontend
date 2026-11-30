// Textos provisorios: reemplazar por los del Kit del cliente (definición 5A).
export const MENSAJES = {
  campoObligatorio: 'Este campo es obligatorio.',
  emailInvalido: 'Ingresá un email válido.',
  passwordCorta: 'La contraseña debe tener al menos 8 caracteres.',
  rolObligatorio: 'Elegí si te registrás como cliente o como técnico.',
  rolInvalido: 'El rol elegido no es válido.',
  telefonoInvalido:
    'Ingresá el código de área sin el 0 y el número sin el 15: son 10 dígitos, por ejemplo 11 6400 4700.',
  barrioInvalido: 'Elegí un barrio de CABA de la lista.',
  especialidadesObligatorias: 'Elegí al menos una especialidad.',
  barriosObligatorios: 'Elegí al menos un barrio donde trabajás.',
  terminosObligatorios: 'Para crear tu cuenta tenés que aceptar los términos y la política de privacidad.',
  emailEnUso: 'Ya existe una cuenta con este email.',
  emailEnMayusculas: 'El email debe enviarse únicamente en minúsculas.',
  credencialesInvalidas: 'Email o contraseña incorrectos.',
  sesionInvalida: 'Tu sesión expiró. Iniciá sesión de nuevo.',
  errorInesperado: 'No pudimos completar la acción. Probá de nuevo en unos minutos.',
  estadoInvalido: 'El estado elegido no es válido.',
  tecnicoNoEncontrado: 'No se encontró el técnico.',
  tecnicoAprobado: (name) => `${name} fue aprobado y ya puede recibir solicitudes.`,
  tecnicoRechazado: (name) => `${name} fue rechazado.`,
}
