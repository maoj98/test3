import { useState, useMemo, useCallback } from 'react';
import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';
import { BarChart2, LineChart, ScatterChart, Grid3X3, Settings, Download, Trash2, Plus } from 'lucide-react';
import { useWorkspaceStore } from '@/store/workspaceStore';
import type { ChartConfig, ChartType, TableColumn } from '@/types';

interface ChartBuilderProps {
  columns: TableColumn[];
  rows: any[];
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 15);
}

const CHART_TYPES: { type: ChartType; label: string; icon: any }[] = [
  { type: 'line', label: '折线图', icon: LineChart },
  { type: 'bar', label: '柱状图', icon: BarChart2 },
  { type: 'scatter', label: '散点图', icon: ScatterChart },
  { type: 'heatmap', label: '热力图', icon: Grid3X3 },
];

export default function ChartBuilder({ columns, rows }: ChartBuilderProps) {
  const { charts, addChart, updateChart, removeChart, selectedQueryId } = useWorkspaceStore();
  const [selectedChartId, setSelectedChartId] = useState<string | null>(null);
  const [showConfig, setShowConfig] = useState(true);

  const selectedChart = useMemo(
    () => charts.find((c) => c.id === selectedChartId) || null,
    [charts, selectedChartId]
  );

  const createNewChart = useCallback(() => {
    if (!selectedQueryId) return;
    const firstNumeric = columns.find((c) => c.type.toLowerCase().includes('int') || c.type.toLowerCase().includes('float') || c.type.toLowerCase().includes('double'));
    const firstColumn = columns[0];

    const newChart: ChartConfig = {
      id: generateId(),
      queryId: selectedQueryId,
      chartType: 'bar',
      xField: firstColumn?.name || '',
      yField: firstNumeric?.name || firstColumn?.name || '',
    };
    addChart(newChart);
    setSelectedChartId(newChart.id);
  }, [selectedQueryId, columns, addChart]);

  const buildOption = useCallback((config: ChartConfig): EChartsOption => {
    if (!config.xField || !config.yField) {
      return {
        title: { text: '请选择 X 和 Y 字段', left: 'center', top: 'center', textStyle: { color: '#9ca3af', fontSize: 14 } },
      };
    }

    const data = rows.map((row) => [row[config.xField], row[config.yField]]);
    const colorField = config.colorField;

    const baseOption: EChartsOption = {
      backgroundColor: 'transparent',
      tooltip: { trigger: config.chartType === 'heatmap' ? 'item' : 'axis', backgroundColor: '#2a3150', borderColor: '#374151', textStyle: { color: '#f3f4f6' } },
      grid: { left: '10%', right: '5%', bottom: '15%', top: '10%' },
      xAxis: { type: config.chartType === 'heatmap' ? 'category' : undefined, data: config.chartType === 'heatmap' ? [...new Set(rows.map((r) => r[config.xField]))] : undefined, axisLabel: { color: '#9ca3af' }, axisLine: { lineStyle: { color: '#374151' } } },
      yAxis: { type: config.chartType === 'heatmap' ? 'category' : 'value', data: config.chartType === 'heatmap' ? [...new Set(rows.map((r) => r[config.yField]))] : undefined, axisLabel: { color: '#9ca3af' }, axisLine: { lineStyle: { color: '#374151' } }, splitLine: { lineStyle: { color: '#374151' } } },
      toolbox: {
        right: 10,
        top: 10,
        feature: {
          dataZoom: { yAxisIndex: 'none', iconStyle: { borderColor: '#9ca3af' } },
          restore: { iconStyle: { borderColor: '#9ca3af' } },
          saveAsImage: { iconStyle: { borderColor: '#9ca3af' } },
        },
      },
    };

    if (config.chartType === 'heatmap') {
      return {
        ...baseOption,
        visualMap: { min: 0, max: Math.max(...rows.map((r) => Number(r[config.yField] || 0))), calculable: true, orient: 'horizontal', left: 'center', bottom: '5%', textStyle: { color: '#9ca3af' }, inRange: { color: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444'] } },
        series: [{ type: 'heatmap', data, label: { show: false }, emphasis: { itemStyle: { shadowBlur: 10, shadowColor: 'rgba(0,0,0,0.5)' } } }],
      };
    }

    if (colorField) {
      const series: any[] = [];
      const categories = [...new Set(rows.map((r) => r[colorField]))];
      categories.forEach((cat) => {
        const catData = rows.filter((r) => r[colorField] === cat).map((row) => [row[config.xField], row[config.yField]]);
        series.push({
          name: String(cat),
          type: config.chartType === 'scatter' ? 'scatter' : config.chartType,
          data: catData,
          smooth: config.chartType === 'line',
          symbolSize: config.chartType === 'scatter' ? 8 : undefined,
        });
      });
      return { ...baseOption, legend: { data: categories, textStyle: { color: '#9ca3af' } }, series };
    }

    return {
      ...baseOption,
      series: [{
        name: config.yField,
        type: config.chartType === 'scatter' ? 'scatter' : config.chartType,
        data,
        smooth: config.chartType === 'line',
        symbolSize: config.chartType === 'scatter' ? 8 : undefined,
        itemStyle: config.chartType === 'scatter' ? { color: '#3b82f6' } : { color: '#3b82f6' },
        lineStyle: config.chartType === 'line' ? { width: 2, color: '#3b82f6' } : undefined,
        areaStyle: config.chartType === 'line' ? { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: 'rgba(59, 130, 246, 0.3)' }, { offset: 1, color: 'rgba(59, 130, 246, 0.05)' }] } } : undefined,
      }],
    };
  }, [rows]);

  const chartOption = useMemo(
    () => selectedChart ? buildOption(selectedChart) : undefined,
    [selectedChart, buildOption]
  );

  const exportAsPng = useCallback(() => {
    const chartInstance = document.querySelector('.echarts-for-react canvas') as HTMLCanvasElement;
    if (chartInstance) {
      const link = document.createElement('a');
      link.download = `chart-${selectedChart?.chartType || 'export'}.png`;
      link.href = chartInstance.toDataURL('image/png');
      link.click();
    }
  }, [selectedChart]);

  if (rows.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-text-muted">
        <BarChart2 className="w-12 h-12 mb-3 opacity-30" />
        <p>请先执行 SQL 查询以获取数据</p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      <div className="panel-header">
        <div className="flex items-center gap-2">
          <span className="panel-title">图表</span>
          <button className="btn btn-primary text-xs py-1" onClick={createNewChart} disabled={!selectedQueryId}>
            <Plus className="w-3.5 h-3.5 inline mr-1" />
            新建图表
          </button>
        </div>
        <div className="flex items-center gap-1">
          <button
            className={`p-1.5 rounded ${showConfig ? 'bg-accent-blue text-white' : 'hover:bg-bg-tertiary text-text-secondary'}`}
            onClick={() => setShowConfig(!showConfig)}
            title="配置"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            className="p-1.5 rounded hover:bg-bg-tertiary text-text-secondary disabled:opacity-50"
            onClick={exportAsPng}
            disabled={!selectedChart}
            title="下载 PNG"
          >
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {showConfig && (
          <div className="w-64 border-r border-border-subtle flex flex-col overflow-y-auto">
            <div className="p-3 border-b border-border-subtle">
              <div className="text-xs font-medium text-text-secondary mb-2">图表列表</div>
              {charts.filter((c) => c.queryId === selectedQueryId).length === 0 ? (
                <p className="text-xs text-text-muted">暂无图表</p>
              ) : (
                <div className="space-y-1">
                  {charts.filter((c) => c.queryId === selectedQueryId).map((chart) => (
                    <div
                      key={chart.id}
                      className={`flex items-center justify-between px-2 py-1.5 rounded cursor-pointer text-sm ${
                        selectedChartId === chart.id ? 'bg-accent-blue/20 text-accent-blue' : 'hover:bg-bg-tertiary text-text-primary'
                      }`}
                      onClick={() => setSelectedChartId(chart.id)}
                    >
                      <span className="truncate">{chart.chartType}</span>
                      <button
                        className="p-0.5 hover:bg-accent-red/20 rounded"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeChart(chart.id);
                          if (selectedChartId === chart.id) setSelectedChartId(null);
                        }}
                      >
                        <Trash2 className="w-3 h-3 text-accent-red" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {selectedChart && (
              <>
                <div className="p-3 border-b border-border-subtle">
                  <div className="text-xs font-medium text-text-secondary mb-2">图表类型</div>
                  <div className="grid grid-cols-2 gap-2">
                    {CHART_TYPES.map((ct) => (
                      <button
                        key={ct.type}
                        className={`flex flex-col items-center gap-1 p-2 rounded border ${
                          selectedChart.chartType === ct.type
                            ? 'border-accent-blue bg-accent-blue/10 text-accent-blue'
                            : 'border-border-subtle hover:border-accent-blue/50 text-text-secondary'
                        }`}
                        onClick={() => updateChart(selectedChart.id, { chartType: ct.type })}
                      >
                        <ct.icon className="w-4 h-4" />
                        <span className="text-xs">{ct.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-3 space-y-3">
                  <div>
                    <label className="text-xs font-medium text-text-secondary block mb-1">X 轴字段</label>
                    <select
                      className="input text-sm py-1"
                      value={selectedChart.xField}
                      onChange={(e) => updateChart(selectedChart.id, { xField: e.target.value })}
                    >
                      {columns.map((col) => (
                        <option key={col.id} value={col.name}>{col.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-secondary block mb-1">Y 轴字段</label>
                    <select
                      className="input text-sm py-1"
                      value={selectedChart.yField}
                      onChange={(e) => updateChart(selectedChart.id, { yField: e.target.value })}
                    >
                      {columns.map((col) => (
                        <option key={col.id} value={col.name}>{col.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-secondary block mb-1">分类字段 (可选)</label>
                    <select
                      className="input text-sm py-1"
                      value={selectedChart.colorField || ''}
                      onChange={(e) => updateChart(selectedChart.id, { colorField: e.target.value || undefined })}
                    >
                      <option value="">无</option>
                      {columns.map((col) => (
                        <option key={col.id} value={col.name}>{col.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        <div className="flex-1 p-4">
          {selectedChart && chartOption ? (
            <ReactECharts
              option={chartOption}
              style={{ height: '100%', width: '100%' }}
              notMerge
              lazyUpdate
            />
          ) : (
            <div className="h-full flex items-center justify-center text-text-muted">
              {charts.length === 0 ? '点击「新建图表」创建' : '请选择一个图表'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
