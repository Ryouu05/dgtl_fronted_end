/**
 * StatCard - 数据卡片组件
 *
 * @description 展示单个数据统计卡片，支持7种类型
 * @author 浮浮酱
 * @date 2026-03-25
 */

import React from 'react';
import { STAT_CARD_COLORS } from '@/types/home.types';
import type { StatCardProps, StatCardType } from '@/types/home.types';
import './StatCard.scss';

/**
 * 数据卡片标签映射
 */
const STAT_CARD_LABELS: Record<StatCardType, string> = {
  avatar: '我的数字人',
  figure: '我的形象',
  background: '我的背景',
  voice: '我的声音',
  knowledge: '我的知识库',
  resource: '我的资源',
  interaction: '交互总次数'
};

/**
 * StatCard 组件
 *
 * @param props - StatCardProps
 * @returns JSX.Element
 */
const StatCard: React.FC<StatCardProps> = ({ type, value, todayChange, detail }) => {
  // 获取卡片颜色和标签
  const color = STAT_CARD_COLORS[type];
  const label = STAT_CARD_LABELS[type];

  // 格式化今日变化显示
  const renderTodayChange = () => {
    if (todayChange === undefined || todayChange === null) return null;

    const sign = todayChange > 0 ? '+' : '';
    const changeText = `${sign}${todayChange}`;

    return (
      <div className="stat-card-description">
        今日 <span style={{ color }}> {changeText}</span>
      </div>
    );
  };

  // 格式化详细描述
  const renderDetail = () => {
    if (!detail) return null;

    return (
      <div className="stat-card-description">
        {detail}
      </div>
    );
  };

  return (
    <div className="stat-card">
      {/* 卡片标签 */}
      <div className="stat-card-label">{label}</div>

      {/* 主数值 */}
      <div
        className="stat-card-value"
        style={{ color }}
      >
        {value}
      </div>

      {/* 今日变化或详细描述 */}
      {renderTodayChange() || renderDetail()}
    </div>
  );
};

export default StatCard;
