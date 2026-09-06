/**
 * Utility xuất dữ liệu dạng CSV / Excel tương thích hoàn hảo với Microsoft Excel và tiếng Việt (UTF-8 BOM).
 */

interface ExportColumn<T> {
  header: string;
  accessor: (item: T) => string | number | boolean | null | undefined;
}

export function exportToCSV<T>(
  data: T[],
  columns: ExportColumn<T>[],
  fileNamePrefix: string = 'export'
) {
  if (!data || data.length === 0) {
    throw new Error('Không có dữ liệu để xuất file');
  }

  // UTF-8 BOM Header để Microsoft Excel nhận diện mã hóa Tiếng Việt chuẩn
  const BOM = '\uFEFF';

  // 1. Tạo hàng Tiêu đề (Header Row)
  const headers = columns.map((col) => `"${col.header.replace(/"/g, '""')}"`).join(',');

  // 2. Tạo các hàng Dữ liệu (Data Rows)
  const rows = data.map((item) =>
    columns
      .map((col) => {
        const val = col.accessor(item);
        if (val === null || val === undefined) return '""';
        const strVal = String(val).replace(/"/g, '""');
        return `"${strVal}"`;
      })
      .join(',')
  );

  const csvContent = BOM + [headers, ...rows].join('\n');

  // 3. Tạo Blob và tải xuống
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const dateStr = new Date().toISOString().split('T')[0];
  const fileName = `${fileNamePrefix}_${dateStr}.csv`;

  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}
