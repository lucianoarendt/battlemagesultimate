/**
 * Completa um mapa por rotação de 180 graus: escreva só a metade de cima, e a de baixo sai justa para os dois lados.
 * `@` vira `&`. Portais ficam com o mesmo número, então cada um liga os dois lados.
 */
export function rotate180(top: string[]): string[] {
  const swap: Record<string, string> = { '@': '&', '&': '@' };
  const bottom = [...top].reverse().map((row) => [...row].reverse().map((c) => swap[c] ?? c).join(''));
  return [...top, ...bottom];
}
