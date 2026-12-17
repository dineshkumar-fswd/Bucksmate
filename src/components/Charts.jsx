import React, { useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';
import { Store, FONT_OPTIONS } from '../utils/store.js';

export function getChartPalette(theme) {
  if (theme === 'dark') {
    return ['#ffffff', '#4ade80', '#a1a1aa', '#60a5fa', '#fbbf24', '#f87171', '#d4d4d8', '#34d399'];
  }
  if (theme === 'emerald') {
    return ['#10b981', '#ecfdf5', '#34d399', '#6ee7b7', '#fbbf24', '#fb7185', '#a7f3d0', '#059669'];
  }
  if (theme === 'ivory') {
    return ['#b45309', '#1c1917', '#15803d', '#d97706', '#57534e', '#b91c1c', '#78716c', '#0f766e'];
  }
  return ['#09090b', '#15803d', '#52525b', '#2563eb', '#d97706', '#dc2626', '#71717a', '#059669'];
}

function getThemeTokens(theme) {
  if (theme === 'dark') {
    return {
      text: '#d4d6de', textStrong: '#ffffff', grid: '#282b36',
      primary: '#ffffff', secondary: '#71717a',
      tooltipBg: '#ffffff', tooltipFg: '#09090b',
      positive: '#4ade80', negative: '#f87171',
      fill: 'rgba(255,255,255,0.08)', ringBorder: '#121318'
    };
  }
  if (theme === 'emerald') {
    return {
      text: '#a7f3d0', textStrong: '#ffffff', grid: '#1b3b30',
      primary: '#10b981', secondary: '#34d399',
      tooltipBg: '#ecfdf5', tooltipFg: '#07130f',
      positive: '#34d399', negative: '#fb7185',
      fill: 'rgba(16,185,129,0.12)', ringBorder: '#0e211b'
    };
  }
  if (theme === 'ivory') {
    return {
      text: '#57534e', textStrong: '#1c1917', grid: '#e7dfd1',
      primary: '#b45309', secondary: '#78716c',
      tooltipBg: '#1c1917', tooltipFg: '#faf6ef',
      positive: '#15803d', negative: '#b91c1c',
      fill: 'rgba(180,83,9,0.09)', ringBorder: '#fffdf9'
    };
  }
  return {
    text: '#4b5563', textStrong: '#09090b', grid: '#e4e4e7',
    primary: '#09090b', secondary: '#a1a1aa',
    tooltipBg: '#09090b', tooltipFg: '#ffffff',
    positive: '#15803d', negative: '#b91c1c',
    fill: 'rgba(9,9,11,0.08)', ringBorder: '#ffffff'
  };
}

function getActiveFont(data) {
  const fontKey = data?.settings?.font || 'calibriVerdana';
  return (FONT_OPTIONS[fontKey] || FONT_OPTIONS.calibriVerdana).stack;
}

function formatAxisTick(val, currency) {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  if (abs >= 100000) return `${sign}${currency}${(abs / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `${sign}${currency}${(abs / 1000).toFixed(1)}K`;
  return `${sign}${currency}${Math.round(abs)}`;
}

export function FlowBarChart({ labels, seriesA, seriesB, labelA = 'Income', labelB = 'Expenses', data }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const theme = data.settings.theme || 'light';
  const currency = data.settings.currency || '₹';
  const fontStack = getActiveFont(data);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (chartRef.current) {
      chartRef.current.destroy();
      chartRef.current = null;
    }

    Chart.defaults.font.family = fontStack;
    const t = getThemeTokens(theme);

    chartRef.current = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: labelA, data: seriesA, backgroundColor: t.primary, borderRadius: 6, maxBarThickness: 28 },
          { label: labelB, data: seriesB, backgroundColor: t.secondary, borderRadius: 6, maxBarThickness: 28 }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              color: t.textStrong,
              boxWidth: 12,
              boxHeight: 12,
              font: { family: fontStack, weight: 'bold', size: 11 }
            }
          },
          tooltip: {
            backgroundColor: t.tooltipBg,
            titleColor: t.tooltipFg,
            bodyColor: t.tooltipFg,
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (ctx) => `${ctx.dataset.label}: ${Store.formatMoney(ctx.parsed.y, data)}`
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: t.text, font: { family: fontStack, size: 11 } } },
          y: {
            beginAtZero: true,
            grid: { color: t.grid },
            border: { display: false },
            ticks: { color: t.text, font: { family: fontStack, size: 11 }, callback: (v) => formatAxisTick(v, currency) }
          }
        }
      }
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [labels, seriesA, seriesB, labelA, labelB, theme, currency, fontStack, data]);

  return (
    <div className="chart-box">
      {labels.length === 0 ? <div className="empty-state">No data for selected period</div> : <canvas ref={canvasRef} />}
    </div>
  );
}

export function SavingsLineChart({ labels, values, seriesLabel = 'Net Savings', data }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const theme = data.settings.theme || 'light';
  const currency = data.settings.currency || '₹';
  const fontStack = getActiveFont(data);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (chartRef.current) {
      chartRef.current.destroy();
      chartRef.current = null;
    }

    Chart.defaults.font.family = fontStack;
    const t = getThemeTokens(theme);

    chartRef.current = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: seriesLabel,
            data: values,
            borderColor: t.primary,
            backgroundColor: t.fill,
            fill: true,
            tension: 0.32,
            borderWidth: 2.5,
            pointRadius: 4.5,
            pointHoverRadius: 6,
            pointBackgroundColor: values.map(v => (v >= 0 ? t.positive : t.negative)),
            pointBorderColor: t.primary,
            pointBorderWidth: 1.5
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: t.tooltipBg,
            titleColor: t.tooltipFg,
            bodyColor: t.tooltipFg,
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (ctx) => `${seriesLabel}: ${Store.formatMoney(ctx.parsed.y, data)}`
            }
          }
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: t.text, font: { family: fontStack, size: 11 } } },
          y: {
            grid: { color: t.grid },
            border: { display: false },
            ticks: { color: t.text, font: { family: fontStack, size: 11 }, callback: (v) => formatAxisTick(v, currency) }
          }
        }
      }
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [labels, values, seriesLabel, theme, currency, fontStack, data]);

  return (
    <div className="chart-box">
      {labels.length === 0 ? <div className="empty-state">No trend data yet</div> : <canvas ref={canvasRef} />}
    </div>
  );
}

export function CategoryDoughnutChart({ items, data }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const theme = data.settings.theme || 'light';
  const fontStack = getActiveFont(data);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (chartRef.current) {
      chartRef.current.destroy();
      chartRef.current = null;
    }

    if (!items.length) return;

    Chart.defaults.font.family = fontStack;
    const t = getThemeTokens(theme);
    const palette = getChartPalette(theme);
    const total = items.reduce((s, i) => s + i.value, 0);

    chartRef.current = new Chart(canvas, {
      type: 'doughnut',
      data: {
        labels: items.map(i => i.name),
        datasets: [
          {
            data: items.map(i => i.value),
            backgroundColor: items.map((_, idx) => palette[idx % palette.length]),
            borderColor: t.ringBorder,
            borderWidth: 2,
            hoverOffset: 6
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '62%',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: t.tooltipBg,
            titleColor: t.tooltipFg,
            bodyColor: t.tooltipFg,
            padding: 10,
            cornerRadius: 8,
            callbacks: {
              label: (ctx) => {
                const val = ctx.parsed || 0;
                const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
                return `${ctx.label}: ${Store.formatMoney(val, data)} (${pct}%)`;
              }
            }
          }
        }
      }
    });

    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [items, theme, fontStack, data]);

  return (
    <div className="chart-box chart-box-sm">
      {items.length === 0 ? <div className="empty-state">No expenses in this period</div> : <canvas ref={canvasRef} />}
    </div>
  );
}
