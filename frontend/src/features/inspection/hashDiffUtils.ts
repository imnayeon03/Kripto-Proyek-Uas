export function countHexDifferences(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  let diff = 0;
  for (let i = 0; i < maxLen; i++) {
    if (a[i] !== b[i]) {
      diff++;
    }
  }
  return diff;
}
