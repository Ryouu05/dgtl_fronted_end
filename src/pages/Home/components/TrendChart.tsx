/**
 * TrendChart - 趋势图表组件
 *
 * @description 使用 Chart.js 渲染折线图，展示数字人使用趋势
 * @author 浮浮酱
 * @date 2026-03-25
 */

import React, { useEffect, useRef } from 'react';
import { Chart } from 'chart.js/auto';
import type { ChartConfiguration, ChartType } from 'chart.js/auto';
import type { TrendData } from '../types';
import './TrendChart.scss';

/**
 * TrendChart 组件 Props
 */
export interface TrendChartProps {
  /** 图表数据 */
  data: TrendData | null;
  /** 是否为暗色主题 */
  isDarkTheme?: boolean;
}

/**
 * TrendChart 组件
 *
 * @param props - TrendChartProps
 * @returns JSX.Element
 */
const TrendChart: React.FC<TrendChartProps> = ({ data, isDarkTheme = true }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);

  // 初始化图表
  useEffect(() => {
    if (!canvasRef.current || !data) return;

    // 销毁旧图表
    if (chartRef.current) {
      chartRef.current.destroy();
    }

    // 根据主题设置颜色
    const gridColor = isDarkTheme ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)';
    const textColor = isDarkTheme ? 'rgba(255, 255, 255, 0.6)' : 'rgba(0, 0, 0, 0.6)';

    // 图表配置
    const config: ChartConfiguration = {
      type: 'line' as ChartType,
      data: {
        labels: data.labels,
        datasets: [{
          label: '交互次数',
          data: data.data,
          borderColor: '#605DFF',
          backgroundColor: 'rgba(96, 93, 255, 0.1)',
          borderWidth: 2,
          tension: 0.4, // 平滑曲线
          fill: true,
          pointRadius: 4,
          pointHoverRadius: 6,
          pointBackgroundColor: '#605DFF',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: isDarkTheme ? 'rgba(0, 0, 0, 0.8)' : 'rgba(255, 255, 255, 0.9)',
            titleColor: isDarkTheme ? '#ffffff' : '#000000',
            bodyColor: isDarkTheme ? '#ffffff' : '#000000',
            borderColor: '#605DFF',
            borderWidth: 1,
            padding: 12,
            displayColors: false,
            callbacks: {
              label: (context) => {
                return `交互次数: ${context.parsed.y}`;
              }
            }
          }
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: {
              color: gridColor,
              drawBorder: false
            },
            ticks: {
              color: textColor,
              font: {
                size: 11
              },
              padding: 8
            }
          },
          x: {
            grid: {
              display: false
            },
            ticks: {
              color: textColor,
              font: {
                size: 11
              },
              padding: 8
            }
          }
        },
        interaction: {
          intersect: false,
          mode: 'index'
        }
      }
    };

    // 创建图表
    const chart = new Chart(canvasRef.current, config);
    chartRef.current = chart;

    // 清理函数
    return () => {
      if (chartRef.current) {
        chartRef.current.destroy();
        chartRef.current = null;
      }
    };
  }, [data, isDarkTheme]);

  // 如果没有数据，显示加载状态
  if (!data) {
    return <div className="trend-chart-loading">加载中...</div>;
  }

  return <canvas ref={canvasRef} />;
};

export default TrendChart;
