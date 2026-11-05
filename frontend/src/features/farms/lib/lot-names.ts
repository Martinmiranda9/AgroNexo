const normalize = (name: string) => name.trim().toLocaleLowerCase('es');

/**
 * Qué falla en cada nombre de lote nuevo: vacío, repetido con un lote que queda en el campo o repetido entre los
 * nuevos (el backend responde 409 en los dos últimos casos). `null` si el nombre está bien. `taken` son los nombres
 * de los lotes que siguen activos (sin los que se reemplazan al dividir o unificar).
 */
export function lotNameIssues(names: string[], taken: string[]): (string | null)[] {
  const takenSet = new Set(taken.map(normalize));
  const counts = new Map<string, number>();
  for (const name of names) {
    const key = normalize(name);
    if (key) counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return names.map((name) => {
    const key = normalize(name);
    if (!key) return 'Poné un nombre para reconocer el lote.';
    if (takenSet.has(key)) return `Ya hay un lote llamado ${name.trim()} en este campo.`;
    if ((counts.get(key) ?? 0) > 1) return `Hay dos lotes llamados ${name.trim()}.`;
    return null;
  });
}

/** Hectáreas válidas para declarar: un número mayor a cero. */
export const isValidHectares = (hectares: number) => Number.isFinite(hectares) && hectares > 0;
