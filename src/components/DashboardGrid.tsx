import { AppState, ChartType, DashboardWidget } from "../types";
import { ChartWidget } from "./ChartWidget";
import { EditableTitle } from "./EditableTitle";

type Props = {
  year: number;
  month: number;
  state: AppState;
  metricKey: string;
  title: string;
  onTitleChange: (value: string) => void;
  onChangeWidget: (widgetId: string, next: Partial<DashboardWidget>) => void;
};

const chartTypes: { value: ChartType; label: string }[] = [
  { value: "metric", label: "指标卡" },
  { value: "line", label: "折线图" },
  { value: "bar", label: "柱状图" },
  { value: "sankey", label: "桑吉图" },
  { value: "analysis", label: "分析卡" },
  { value: "ranking", label: "排行榜" }
];

export function DashboardGrid({ year, month, state, metricKey, title, onTitleChange, onChangeWidget }: Props) {
  return (
    <section className="mt-6">
      <div className="mb-4 flex items-end justify-between gap-4 max-sm:block">
        <div>
          <EditableTitle value={title} onChange={onTitleChange} className="text-xl font-extrabold" fallback="数据看板" />
          <p className="mt-1 text-xs font-bold text-slate-500">每个模块可以切换图表类型和指标，配置会自动保存在浏览器本地。</p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-5 max-xl:grid-cols-1">
        {state.widgets.map((widget) => (
          <article key={widget.id} className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-start justify-between gap-3 max-sm:block">
              <div>
                <EditableTitle
                  value={widget.title}
                  onChange={(value) => onChangeWidget(widget.id, { title: value })}
                  className="text-lg font-extrabold"
                  fallback="未命名看板"
                />
                <p className="mt-1 text-xs font-bold text-slate-400">{year}年{month}月</p>
              </div>
              <div className="flex gap-2 max-sm:mt-3">
                <select
                  className="compact-select"
                  value={widget.type}
                  onChange={(event) => onChangeWidget(widget.id, { type: event.target.value as ChartType })}
                >
                  {chartTypes.map((type) => <option key={type.value} value={type.value}>{type.label}</option>)}
                </select>
                <select
                  className="compact-select"
                  value={widget.metricKey ?? metricKey}
                  onChange={(event) => onChangeWidget(widget.id, { metricKey: event.target.value })}
                >
                  {state.metrics.map((metric) => <option key={metric.key} value={metric.key}>{metric.name}</option>)}
                </select>
              </div>
            </div>
            <ChartWidget
              widget={widget}
              year={year}
              month={month}
              records={state.records}
              metrics={state.metrics}
              fallbackMetricKey={metricKey}
            />
          </article>
        ))}
      </div>
    </section>
  );
}
