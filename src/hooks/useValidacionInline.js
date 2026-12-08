// Campos que no se validan al salir: en radios y checkboxes el error aparecería con solo pasar con Tab.
// Se corrigen solos al elegir una opción (alCambiar).
const SIN_VALIDAR_AL_SALIR = ['checkbox', 'radio']

// `errores` con el error de `campo` según `validacion` (el resultado de validar todo el formulario).
function conErrorDe(errores, validacion, campo) {
  const { [campo]: _anterior, ...resto } = errores
  return validacion[campo] ? { ...resto, [campo]: validacion[campo] } : resto
}

// Validación inline: cada campo se valida al salir de él (onBlur del formulario, que recibe el de todos los
// campos) y, si ya muestra un error, se vuelve a validar con cada cambio para que el error desaparezca apenas
// se corrige. Al enviar, el formulario sigue validando todo junto.
// `validar(values)` es el mismo validador del envío (utils/validaciones.js).
export function useValidacionInline(validar, values, setErrors) {
  const alSalir = (e) => {
    const { name, type } = e.target
    if (!name || SIN_VALIDAR_AL_SALIR.includes(type)) return
    setErrors((errores) => conErrorDe(errores, validar(values), name))
  }

  // `campo` es la clave del error (por ejemplo, license-GAS) y `siguientes`, los valores con el cambio aplicado.
  const alCambiar = (campo, siguientes) =>
    setErrors((errores) => (errores[campo] ? conErrorDe(errores, validar(siguientes), campo) : errores))

  return { alSalir, alCambiar }
}
