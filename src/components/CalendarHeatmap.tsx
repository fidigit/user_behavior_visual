import { DailyRecord, MetricConfig, TagConfig } from "../types";
import { comparisonText, dateKey, daysInMonth, formatNumber, getComparisons, heatColor, monthRecords, recordsByDate } from "../utils";

type Props = {
  year: number;
  month: number;
  metric: MetricConfig;
  records: DailyRecord[];
  tags: TagConfig[];
  selectedDate: string;
  onSelectDate: (date: string, origin?: { x: number; y: number }) => void;
  fontKey: string;
  showComparisons: boolean;
};

const weekdays = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

const fontClasses: Record<string, string> = {
  system: "font-calendar-system",
  noto: "font-calendar-noto",
  alibaba: "font-calendar-alibaba",
  harmony: "font-calendar-harmony",
  din: "font-calendar-din",
  kaiti: "font-calendar-kaiti"
};

export function CalendarHeatmap({ year, month, metric, records, tags, selectedDate, onSelectDate, fontKey, showComparisons }: Props) {
  const map = recordsByDate(records);
  const values = monthRecords(records, year, month)
    .map((record) => record.metrics[metric.key])
    .filter((value): value is number => typeof value === "number");
  const min = values.length ? Math.min(...values) : 0;
  const max = values.length ? Math.max(...values) : 0;
  const firstDay = new Date(year, month - 1, 1).getDay() || 7;
  const blanks = firstDay - 1;
  const cells = [
    ...Array.from({ length: blanks }, (_, index) => ({ kind: "blank" as const, id: `blank-${index}` })),
    ...Array.from({ length: daysInMonth(year, month) }, (_, index) => ({ kind: "day" as const, day: index + 1, id: String(index + 1) }))
  ];

  return (
    <div className="mt-3">
      <div className="calendar-shell">
      <div className="grid grid-cols-7 gap-2 text-center text-xs font-extrabold text-slate-600 max-sm:hidden">
        {weekdays.map((day) => <div key={day}>{day}</div>)}
      </div>
      <div className="mt-2 grid grid-cols-7 gap-2">
        {cells.map((cell) => {
          if (cell.kind === "blank") return <div key={cell.id} className="max-sm:hidden" />;
          const key = dateKey(year, month, cell.day);
          const record = map.get(key);
          const value = record?.metrics[metric.key];
          const amount = record?.metrics.amount;
          const impressions = record?.metrics.leads;
          const cost = record?.metrics.cost;
          const ecpm = impressions && cost ? (cost / impressions) * 1000 : undefined;
          const cellTags = getRecordTags(record, tags);
          const current = new Date(year, month - 1, cell.day);
          const dow = current.getDay();
          const isWeekend = dow === 0 || dow === 6;
          const visibleCellTags = cellTags.slice(0, showComparisons ? 1 : 3);
          const renderedTagCount = visibleCellTags.length + (isWeekend && !record ? 1 : 0);
          const comparisons = getComparisons(records, key, metric.key);
          const bg = value === undefined ? "#eef2f6" : heatColor(value, min, max, metric.color);

          return (
            <button
              key={key}
              className={`calendar-cell tag-count-${Math.min(renderedTagCount, 3)} ${fontClasses[fontKey] ?? fontClasses.system} ${selectedDate === key ? "ring-2 ring-blue-500" : ""}`}
              style={{ background: isWeekend && value === undefined ? "#eef2f6" : bg }}
              onClick={(event) => {
                const rect = event.currentTarget.getBoundingClientRect();
                onSelectDate(key, { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
              }}
            >
              <span className="calendar-card-date">{cell.day}</span>
              <span className="calendar-workday-badge">{isWeekend ? "放假日" : "工作日"}</span>
              <span className="calendar-card-amount">{formatCurrency(amount ?? value)}</span>
              <span className="calendar-card-meta">
                {formatNumber(impressions, "")} 展示 ·
              </span>
              <span className="calendar-card-meta">eCPM {ecpm === undefined ? "--" : ecpm.toFixed(2)}</span>
              <span className="calendar-card-tags">
                {visibleCellTags.map((tag) => (
                  <span
                    key={tag.id}
                    className="calendar-tag-pill"
                    style={{ background: tag.color, color: tag.textColor ?? "#fff" }}
                  >
                    {tag.label}：{tag.id === "key-node" ? "618期间" : record?.note || "待跟进"}
                  </span>
                ))}
                {isWeekend && !record ? <span className="calendar-tag-pill muted">周末 / 暂无数据</span> : null}
              </span>
              <span className="calendar-popover" aria-hidden="true">
                <span className="block text-xs font-extrabold text-slate-400">{key}</span>
                <span className="mt-2 block text-lg font-black text-slate-950">{formatNumber(value, metric.unit)}</span>
                <span className="mt-1 block text-xs font-extrabold" style={{ color: metric.color }}>{metric.name}</span>
                <span className="mt-4 grid gap-2 text-xs font-bold text-slate-600">
                  <span className="flex justify-between gap-3"><b>日同比</b><em>{comparisonText(comparisons.dayYoY)}</em></span>
                  <span className="flex justify-between gap-3"><b>周同比</b><em>{comparisonText(comparisons.weekYoY)}</em></span>
                  <span className="flex justify-between gap-3"><b>月同比</b><em>{comparisonText(comparisons.monthYoY)}</em></span>
                </span>
                <span className="mt-4 block rounded bg-slate-50 px-3 py-2 text-xs font-semibold leading-5 text-slate-500">
                  {cellTags.length ? cellTags.map((tag) => tag.label).join(" / ") : record?.note || (isWeekend ? "周末日期，可补充数据。" : "点击单元格可编辑当天指标。")}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      </div>
    </div>
  );
}

function formatCurrency(value?: number) {
  if (value === undefined || Number.isNaN(value)) return "--";
  return `¥${Math.round(value).toLocaleString("zh-CN")}`;
}

function getRecordTags(record: DailyRecord | undefined, tags: TagConfig[]) {
  return (record?.tags ?? [])
    .map((id) => tags.find((tag) => tag.id === id))
    .filter((tag): tag is TagConfig => Boolean(tag));
}
