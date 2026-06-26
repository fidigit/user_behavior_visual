import { DailyRecord, MetricConfig } from "../types";
import { dateKey, daysInMonth, recordsByDate } from "../utils";
import { EditableTitle } from "./EditableTitle";

type Props = {
  year: number;
  month: number;
  records: DailyRecord[];
  metrics: MetricConfig[];
  title: string;
  onTitleChange: (value: string) => void;
  onPatchMetric: (date: string, metricKey: string, value: number) => void;
  onUpdateNote: (date: string, note: string) => void;
};

export function DataEditor({ year, month, records, metrics, title, onTitleChange, onPatchMetric, onUpdateNote }: Props) {
  const map = recordsByDate(records);
  const days = Array.from({ length: daysInMonth(year, month) }, (_, index) => index + 1);

  return (
    <section className="mt-9 rounded-md border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between gap-4 max-sm:block">
        <div>
          <EditableTitle value={title} onChange={onTitleChange} className="text-xl font-extrabold" fallback="数据编辑表" />
          <p className="mt-1 text-xs font-bold text-slate-500">按日期维护通用指标，保存后日历和图表自动更新。</p>
        </div>
        <div className="rounded-md border border-slate-200 bg-slate-50 px-5 py-2 text-xs font-bold text-slate-500 max-sm:mt-3">
          {year}年{month}月
        </div>
      </div>
      <div className="mt-5 overflow-x-auto">
        <table className="min-w-full border-separate border-spacing-0 text-left text-sm">
          <thead>
            <tr>
              <th className="table-head">日期</th>
              {metrics.map((metric) => <th key={metric.key} className="table-head">{metric.name}</th>)}
              <th className="table-head">备注</th>
            </tr>
          </thead>
          <tbody>
            {days.map((day) => {
              const key = dateKey(year, month, day);
              const record = map.get(key);
              return (
                <tr key={key}>
                  <td className="table-cell font-bold text-slate-700">{key}</td>
                  {metrics.map((metric) => (
                    <td key={metric.key} className="table-cell">
                      <input
                        className="table-input"
                        type="number"
                        value={record?.metrics[metric.key] ?? ""}
                        onChange={(event) => onPatchMetric(key, metric.key, Number(event.target.value))}
                      />
                    </td>
                  ))}
                  <td className="table-cell">
                    <input
                      className="table-input min-w-[180px]"
                      value={record?.note ?? ""}
                      onChange={(event) => onUpdateNote(key, event.target.value)}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
