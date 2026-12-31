// src/api/mock/biSetMock.js
const WEEK_NAMES = ['日', '一', '二', '三', '四', '五', '六'];

function getWeekLabel(dateStr) {
  if (!dateStr) return '';
  const dt = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(dt.getTime())) return '';
  return WEEK_NAMES[dt.getDay()];
}

function formatNow() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export const mockContrastStore = {
  months: ['2026-12', '2026-11', '2026-10'],
  byYM: {
    '2026-12': [
      {
        report_date: '2026-12-29',
        report_week: getWeekLabel('2026-12-29'),
        contrast_date: '2025-12-30',
        contrast_week: getWeekLabel('2025-12-30'),
        access_id: 'admin',
        access_date: '2026-12-01 09:00:00',
      },
      {
        report_date: '2026-12-30',
        report_week: getWeekLabel('2026-12-30'),
        contrast_date: '2025-12-31',
        contrast_week: getWeekLabel('2025-12-31'),
        access_id: 'admin',
        access_date: '2026-12-01 09:00:00',
      },
      {
        report_date: '2026-12-31',
        report_week: getWeekLabel('2026-12-31'),
        contrast_date: '2026-01-01',
        contrast_week: getWeekLabel('2026-01-01'),
        access_id: 'admin',
        access_date: '2026-12-01 09:00:00',
      },
    ],
    '2026-11': [
      {
        report_date: '2026-11-29',
        report_week: getWeekLabel('2026-11-29'),
        contrast_date: '2025-11-30',
        contrast_week: getWeekLabel('2025-11-30'),
        access_id: 'david',
        access_date: '2026-11-02 10:15:00',
      },
      {
        report_date: '2026-11-30',
        report_week: getWeekLabel('2026-11-30'),
        contrast_date: '2025-12-01',
        contrast_week: getWeekLabel('2025-12-01'),
        access_id: 'david',
        access_date: '2026-11-02 10:15:00',
      },
    ],
    '2026-10': [
      {
        report_date: '2026-10-30',
        report_week: getWeekLabel('2026-10-30'),
        contrast_date: '2025-10-31',
        contrast_week: getWeekLabel('2025-10-31'),
        access_id: 'admin',
        access_date: '2026-10-01 08:30:00',
      },
      {
        report_date: '2026-10-31',
        report_week: getWeekLabel('2026-10-31'),
        contrast_date: '2025-11-01',
        contrast_week: getWeekLabel('2025-11-01'),
        access_id: 'admin',
        access_date: '2026-10-01 08:30:00',
      },
    ],
  },
};

export function buildMockAllContrastResponse() {
  return {
    Success: 'Y',
    mock: true,
    rows: mockContrastStore.months.map((report_ym) => ({ report_ym })),
  };
}

export function buildMockContrastByYMResponse(ym) {
  const key = String(ym || '').trim();
  const list = mockContrastStore.byYM[key] || [];
  return {
    Success: 'Y',
    mock: true,
    rows: list.map((item) => ({ ...item })),
  };
}

export function buildMockSaveContrastResponse(dataRows = [], loginId = 'mock_user') {
  const nowStr = formatNow();
  for (const row of dataRows) {
    const reportDate = row.report_date;
    const contrastDate = row.contrast_date;
    if (!reportDate) continue;
    const ym = reportDate.slice(0, 7);
    if (!mockContrastStore.months.includes(ym)) {
      mockContrastStore.months.unshift(ym);
    }
    const list = mockContrastStore.byYM[ym] || [];
    const target = list.find((item) => item.report_date === reportDate);
    if (target) {
      target.contrast_date = contrastDate;
      target.contrast_week = getWeekLabel(contrastDate);
      target.access_id = loginId;
      target.access_date = nowStr;
    } else {
      list.push({
        report_date: reportDate,
        report_week: getWeekLabel(reportDate),
        contrast_date: contrastDate,
        contrast_week: getWeekLabel(contrastDate),
        access_id: loginId,
        access_date: nowStr,
      });
    }
    mockContrastStore.byYM[ym] = list;
  }

  return {
    Success: 'Y',
    mock: true,
    updatedCount: dataRows.length,
    access_date: nowStr,
  };
}