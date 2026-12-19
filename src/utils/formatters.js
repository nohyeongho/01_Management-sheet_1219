import * as XLSX from 'xlsx';

export function formatDuration(seconds) {
  if (seconds === null || seconds === undefined || seconds === '') return null;
  const num = Number(seconds);
  if (Number.isNaN(num)) return null;
  const mins = Math.floor(num / 60);
  const secs = Math.floor(num % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatDurationKorean(seconds) {
  if (seconds === null || seconds === undefined || seconds === '') return '미등록';
  const num = Number(seconds);
  if (Number.isNaN(num)) return '미등록';
  const hours = Math.floor(num / 3600);
  const mins = Math.floor((num % 3600) / 60);
  const secs = Math.floor(num % 60);
  if (hours > 0) return `${hours}시간 ${mins}분`;
  if (mins > 0) return `${mins}분 ${secs}초`;
  return `${secs}초`;
}

export function parseTags(tagStr) {
  if (!tagStr || typeof tagStr !== 'string') return [];
  const raw = tagStr
    .split('#')
    .map((t) => t.trim())
    .filter(Boolean);
  return Array.from(new Set(raw));
}

export function getMetaStatus(row) {
  const hasDuration = row.길이_초 !== null && row.길이_초 !== undefined && row.길이_초 !== '' && Number(row.길이_초) > 0;
  const hasTags = Boolean(row.태그 && String(row.태그).trim().length > 0);
  if (hasDuration && hasTags) return '완비';
  if (!hasDuration && !hasTags) return '길이·태그 누락';
  if (!hasDuration) return '길이 누락';
  return '태그 누락';
}

export function exportToXlsx(rows, filename = '배움마당_필터결과.xlsx') {
  const cleanRows = rows.map(({ id, ...rest }) => rest);
  const ws = XLSX.utils.json_to_sheet(cleanRows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '배움마당');
  XLSX.writeFile(wb, filename);
}

export async function parseExcelFile(file) {
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array', cellDates: true });
  const sheetName = wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json(ws, { defval: null });

  return rawRows.map((row, idx) => {
    let uploadDate = row['업로드일'];
    if (uploadDate instanceof Date && !Number.isNaN(uploadDate.getTime())) {
      const y = uploadDate.getFullYear();
      const m = String(uploadDate.getMonth() + 1).padStart(2, '0');
      const d = String(uploadDate.getDate()).padStart(2, '0');
      uploadDate = `${y}-${m}-${d}`;
    } else if (typeof uploadDate === 'number') {
      const parsed = XLSX.SSF.parse_date_code(uploadDate);
      if (parsed) {
        uploadDate = `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
      }
    } else if (uploadDate != null) {
      uploadDate = String(uploadDate).slice(0, 10);
    }

    return {
      id: idx + 1,
      제품군: row['제품군'] ?? '',
      세부제품: row['세부제품'] ?? '',
      제목: row['제목'] ?? '',
      URL: row['URL'] ?? '',
      업로드일: uploadDate ?? '',
      길이_초: row['길이_초'] !== null && row['길이_초'] !== '' ? Number(row['길이_초']) : null,
      모델코드: row['모델코드'] != null ? String(row['모델코드']) : '',
      태그: row['태그'] ?? null,
      콘텐츠ID: row['콘텐츠ID'] != null ? String(row['콘텐츠ID']) : '',
      제품군코드: row['제품군코드'] ?? null,
      세부제품코드: row['세부제품코드'] != null ? String(row['세부제품코드']) : '',
    };
  });
}
