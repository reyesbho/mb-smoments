// Para buscar sin importar mayúsculas ni acentos: "limon" encuentra "Limón"
export const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

// Las categorías se guardan como "rosca_reyes"; en pantalla se leen "Rosca reyes"
export const categoriaLabel = (descripcion?: string) => {
  if (!descripcion) return '';
  const texto = descripcion.replace(/_/g, ' ').trim();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
};
