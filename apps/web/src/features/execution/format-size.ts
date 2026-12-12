/** Peso para mostrar: «0,8 MB» (coma decimal) o «12 KB». */
export function formatSize(bytes: number): string {
  if (bytes <= 0) return '0 KB';
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1).replace('.', ',')} MB`;
  return `${Math.max(1, Math.round(bytes / 1000))} KB`;
}
