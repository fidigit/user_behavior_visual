import { Comparison, DailyRecord } from "./types";

export function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function dateKey(year: number, month: number, day: number) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function daysInMonth(year: number, month: number) {
  return new Date(year, month, 0).getDate();
}

export function parseDateKey(key: string) {
  const [year, month, day] = key.split("-").map(Number);
  return { year, month, day };
}

export function formatNumber(value: number | undefined, unit = "") {
  if (value === undefined || Number.isNaN(value)) return "--";
  const formatted = Math.abs(value) >= 1000 ? Math.round(value).toLocaleString("zh-CN") : value.toLocaleString("zh-CN");
  return `${formatted}${unit}`;
}

export function percentChange(current?: number, previous?: number) {
  if (current === undefined || previous === undefined || previous === 0) return undefined;
  return ((current - previous) / previous) * 100;
}

export function comparisonText(value?: number) {
  if (value === undefined || Number.isNaN(value)) return "--";
  const sign = value > 0 ? "+" : "";
  return `${sign}${value.toFixed(1)}%`;
}

export function getMetric(record: DailyRecord | undefined, metricKey: string) {
  return record?.metrics?.[metricKey];
}

export function recordsByDate(records: DailyRecord[]) {
  return new Map(records.map((record) => [record.date, record]));
}

export function monthRecords(records: DailyRecord[], year: number, month: number) {
  const prefix = `${year}-${pad(month)}-`;
  return records.filter((record) => record.date.startsWith(prefix));
}

export function monthTotal(records: DailyRecord[], year: number, month: number, metricKey: string) {
  return monthRecords(records, year, month).reduce((sum, record) => sum + (record.metrics[metricKey] ?? 0), 0);
}

export function weekRange(date: Date) {
  const day = date.getDay() || 7;
  const start = new Date(date);
  start.setDate(date.getDate() - day + 1);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { start, end };
}

export function sumRange(records: DailyRecord[], start: Date, end: Date, metricKey: string) {
  const startTime = start.getTime();
  const endTime = end.getTime();
  return records.reduce((sum, record) => {
    const { year, month, day } = parseDateKey(record.date);
    const current = new Date(year, month - 1, day).getTime();
    return current >= startTime && current <= endTime ? sum + (record.metrics[metricKey] ?? 0) : sum;
  }, 0);
}

export function getComparisons(records: DailyRecord[], date: string, metricKey: string): Comparison {
  const map = recordsByDate(records);
  const record = map.get(date);
  const currentValue = getMetric(record, metricKey);
  const { year, month, day } = parseDateKey(date);
  const previousYearDate = dateKey(year - 1, month, day);
  const previousYearValue = getMetric(map.get(previousYearDate), metricKey);

  const currentDate = new Date(year, month - 1, day);
  const currentWeek = weekRange(currentDate);
  const previousWeekStart = new Date(currentWeek.start);
  previousWeekStart.setFullYear(previousWeekStart.getFullYear() - 1);
  const previousWeekEnd = new Date(currentWeek.end);
  previousWeekEnd.setFullYear(previousWeekEnd.getFullYear() - 1);

  const currentWeekTotal = sumRange(records, currentWeek.start, currentWeek.end, metricKey);
  const previousWeekTotal = sumRange(records, previousWeekStart, previousWeekEnd, metricKey);
  const currentMonthTotal = monthTotal(records, year, month, metricKey);
  const previousMonthTotal = monthTotal(records, year - 1, month, metricKey);

  return {
    dayYoY: percentChange(currentValue, previousYearValue),
    weekYoY: percentChange(currentWeekTotal, previousWeekTotal),
    monthYoY: percentChange(currentMonthTotal, previousMonthTotal)
  };
}

export function heatColor(value: number, min: number, max: number, color: string) {
  if (max <= min) return "rgba(49, 95, 143, 0.16)";
  const ratio = Math.max(0.08, Math.min(1, (value - min) / (max - min)));
  const rgb = hexToRgb(color);
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${0.10 + ratio * 0.42})`;
}

function hexToRgb(hex: string) {
  const normalized = hex.replace("#", "");
  const value = parseInt(normalized.length === 3 ? normalized.split("").map((x) => x + x).join("") : normalized, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255
  };
}
