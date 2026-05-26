export function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

export function getFileType(fileName: string): 'csv' | 'parquet' | null {
  const ext = fileName.split('.').pop()?.toLowerCase();
  if (ext === 'csv') return 'csv';
  if (ext === 'parquet' || ext === 'pq') return 'parquet';
  return null;
}

export function sanitizeTableName(fileName: string): string {
  const nameWithoutExt = fileName
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9_]/g, '_');
  if (/^\d/.test(nameWithoutExt)) {
    return `t_${nameWithoutExt}`;
  }
  return nameWithoutExt || `table_${Date.now()}`;
}
