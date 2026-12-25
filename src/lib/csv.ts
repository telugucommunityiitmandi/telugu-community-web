export function toCsv(rows: readonly (readonly unknown[])[]): string {
  const lines = rows.map((row) =>
    row.map((value) => {
      const cell = value === null || value === undefined ? '' : String(value);
      const safeCell = /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell;
      return `"${safeCell.replace(/"/g, '""')}"`;
    }).join(','),
  );
  return `\uFEFF${lines.join('\r\n')}`;
}
