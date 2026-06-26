import { X } from "lucide-react";
import { CSSProperties } from "react";
import { DailyRecord, MetricConfig, TagConfig } from "../types";
import { comparisonText, formatNumber, getComparisons } from "../utils";

type Props = {
  date: string;
  record?: DailyRecord;
  metrics: MetricConfig[];
  records: DailyRecord[];
  tags: TagConfig[];
  origin: { x: number; y: number };
  onClose: () => void;
};

export function DateDetailModal({ date, record, metrics, records, tags, origin, onClose }: Props) {
  const activeTags = (record?.tags ?? [])
    .map((id) => tags.find((tag) => tag.id === id))
    .filter((tag): tag is TagConfig => Boolean(tag));
  return (
    <div className="detail-backdrop" onClick={onClose}>
      <section
        className="detail-modal"
        style={{ "--origin-x": `${origin.x}px`, "--origin-y": `${origin.y}px` } as CSSProperties}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <div className="text-xs font-extrabold text-slate-400">日期详情</div>
            <h2 className="mt-2 text-3xl font-black leading-tight">{date}</h2>
            <p className="mt-2 text-sm font-semibold text-slate-500">
              展示当前单元格下全部指标、日同比、周同比、月同比与备注信息。
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {activeTags.map((tag) => (
                <span key={tag.id} className="rounded px-3 py-1 text-xs font-semibold" style={{ background: tag.color, color: tag.textColor ?? "#fff" }}>
                  {tag.label}
                </span>
              ))}
            </div>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="关闭详情窗口">
            <X size={20} />
          </button>
        </header>

        <div className="mt-6 grid grid-cols-4 gap-4 max-xl:grid-cols-2 max-sm:grid-cols-1">
          {metrics.map((metric) => {
            const value = record?.metrics[metric.key];
            const comparisons = getComparisons(records, date, metric.key);
            return (
              <article key={metric.key} className="rounded-md border border-slate-200 bg-slate-50 p-5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-extrabold text-slate-500">{metric.name}</span>
                  <span className="h-3 w-3 rounded-full" style={{ background: metric.color }} />
                </div>
                <div className="mt-4 text-3xl font-black" style={{ color: metric.color }}>
                  {formatNumber(value, metric.unit)}
                </div>
                <div className="mt-5 grid gap-2 text-sm font-bold text-slate-600">
                  <span className="detail-row"><b>日同比</b><em>{comparisonText(comparisons.dayYoY)}</em></span>
                  <span className="detail-row"><b>周同比</b><em>{comparisonText(comparisons.weekYoY)}</em></span>
                  <span className="detail-row"><b>月同比</b><em>{comparisonText(comparisons.monthYoY)}</em></span>
                </div>
              </article>
            );
          })}
        </div>

        <div className="mt-6 grid grid-cols-[1fr_1.4fr] gap-5 max-lg:grid-cols-1">
          <section className="rounded-md border border-slate-200 bg-white p-5">
            <h3 className="text-lg font-black">单元格原始数据</h3>
            <dl className="mt-4 grid gap-3 text-sm">
              <div className="detail-dl-row"><dt>日期</dt><dd>{date}</dd></div>
              {metrics.map((metric) => (
                <div key={metric.key} className="detail-dl-row">
                  <dt>{metric.name}</dt>
                  <dd>{formatNumber(record?.metrics[metric.key], metric.unit)}</dd>
                </div>
              ))}
              <div className="detail-dl-row"><dt>备注</dt><dd>{record?.note || "--"}</dd></div>
            </dl>
          </section>

          <section className="rounded-md border border-blue-100 bg-blue-50 p-5">
            <h3 className="text-lg font-black text-blue-800">数据解读</h3>
            <p className="mt-4 text-sm font-semibold leading-7 text-slate-600">
              这个详情窗口用于承接 hover 摘要后的深度查看。后续可以继续在这里放入更完整的用户场景、分渠道明细、
              漏斗路径、日志列表或针对该日期的分析结论。
            </p>
            <div className="mt-5 rounded-md bg-white/70 p-4 text-sm font-bold text-slate-600">
              当前为通用数据模型，所有字段来自该日期的 <code className="rounded bg-slate-100 px-1">metrics</code> 字典。
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}
