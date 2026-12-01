/**
 * Construye dinámicamente cláusulas `SET col = $n` para actualizaciones parciales (PATCH)
 * evitando SQL injection mediante parámetros posicionales.
 */
export function buildPartialUpdate<T extends object>(
  dto: T,
  allowedColumns: readonly (keyof T & string)[],
  startIndex = 1
): { setClause: string; values: unknown[]; nextIndex: number } {
  const assignments: string[] = [];
  const values: unknown[] = [];
  let index = startIndex;

  for (const col of allowedColumns) {
    const value = dto[col];
    if (value !== undefined) {
      assignments.push(`${col} = $${index}`);
      values.push(value);
      index += 1;
    }
  }

  return {
    setClause: assignments.join(", "),
    values,
    nextIndex: index,
  };
}
