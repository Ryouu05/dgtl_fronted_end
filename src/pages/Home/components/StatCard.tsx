import React from 'react';
import { STAT_CARD_COLORS } from '@/types/home.types';
import type { StatCardProps, StatCardType } from '@/types/home.types';
import './StatCard.scss';

const STAT_CARD_LABELS: Record<StatCardType, string> = {
  avatar: '我的数字人',
  figure: '我的形象',
  background: '我的背景',
  voice: '我的声音',
  knowledge: '我的知识库',
  resource: '我的资源',
  interaction: '交互总次数',
};

const StatCard: React.FC<StatCardProps> = ({ type, value, todayChange, detail }) => {
  const color = STAT_CARD_COLORS[type];
  const label = STAT_CARD_LABELS[type];

  const renderFooter = () => {
    if (todayChange !== undefined && todayChange !== null) {
      const sign = todayChange > 0 ? '+' : '';
      return (
        <div className="stat-card-description">
          今日 <span style={{ color }}>{`${sign}${todayChange}`}</span>
        </div>
      );
    }

    if (detail) {
      return <div className="stat-card-description">{detail}</div>;
    }

    return <div className="stat-card-description stat-card-description-placeholder">-</div>;
  };

  return (
    <div className="stat-card">
      <div className="stat-card-label">{label}</div>
      <div className="stat-card-value-row">
        <div className="stat-card-value" style={{ color }}>
          {value}
        </div>
      </div>
      <div className="stat-card-footer">
        {renderFooter()}
      </div>
    </div>
  );
};

export default StatCard;
