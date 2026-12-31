// src/api/mock/biReportMock.js
export function createMockExcelUrl(prefix, dateStr) {
  const cleanDate = (dateStr || new Date().toISOString().slice(0, 10)).replace(/-/g, '');
  const now = new Date();
  const hm = `${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}`;
  return `/mock/DownloadContentRoot/BIReport/${prefix}${cleanDate}${hm}.xlsx`;
}

export const mockBiReportHistory = [
  {
    apiKey: 'genSaleAnalysisExcel',
    title: '樓層部類業績分析',
    fileName: 'SaleAnalysis202612310956.xlsx',
    url: '/mock/DownloadContentRoot/BIReport/SaleAnalysis202612310956.xlsx',
    sale_s_date: '2026-12-31',
    sale_e_date: '',
    search_floor: 'All',
    isContrast: 'false',
    generatedAt: '2026-12-31 09:56:00',
  },
];