/**
 * QuotaPanel - 剩余额度面板组件
 *
 * @description 展示账号额度使用情况（空间容量、形象生成次数、声音克隆次数）
 * @author 浮浮酱
 * @date 2026-03-25
 */

import React from 'react';
import { calculateHomePercentage } from '@/services/home.service';
import type { QuotaData } from '@/types/home.types';
import './QuotaPanel.scss';

/**
 * QuotaPanel 组件 Props
 */
interface QuotaPanelProps {
  /** 额度数据 */
  data: QuotaData | null;
}

/**
 * QuotaPanel 组件
 *
 * @param props - QuotaPanelProps
 * @returns JSX.Element
 */
const QuotaPanel: React.FC<QuotaPanelProps> = ({ data }) => {
  // 如果数据未加载，显示加载状态
  if (!data) {
    return (
      <div className="quota-panel">
        <div className="quota-loading">加载中...</div>
      </div>
    );
  }

  const { storage, figureGeneration, voiceCloning } = data;

  // 计算空间容量百分比
  const storagePercentage = calculateHomePercentage(storage.used, storage.total);
  const figurePercentage = calculateHomePercentage(figureGeneration.used, figureGeneration.total);
  const voicePercentage = calculateHomePercentage(voiceCloning.used, voiceCloning.total);

  // 计算剩余容量
  const storageRemaining = storage.total - storage.used;
  const figureRemaining = figureGeneration.total - figureGeneration.used;
  const voiceRemaining = voiceCloning.total - voiceCloning.used;

  return (
    <div className="quota-panel">
      {/* 面板头部 */}
      <div className="quota-header">
        <div className="quota-title-group">
          <h3 className="quota-title">💳 剩余额度</h3>
          <p className="quota-subtitle">数据实时更新</p>
        </div>
      </div>

      {/* 额度内容 */}
      <div className="quota-content">
        {/* 空间容量 */}
        <div className="quota-item">
          <div className="quota-item-header">
            <span className="quota-label">
              <span className="quota-icon">💾</span>
              空间容量
            </span>
            <span className="quota-value quota-value-orange">
              {storage.used.toFixed(1)} GB / {storage.total.toFixed(1)} GB
            </span>
          </div>

          {/* 进度条 */}
          <div className="progress-bar">
            <div
              className="progress-fill progress-fill-orange"
              style={{ width: `${storagePercentage}%` }}
            />
          </div>

          {/* 分类明细和剩余 */}
          <div className="quota-detail">
            <span className="quota-breakdown">
              形象 {storage.breakdown.figure.toFixed(1)}GB ·
              背景 {storage.breakdown.background.toFixed(1)}GB ·
              知识库 {storage.breakdown.knowledge.toFixed(1)}GB ·
              资源 {storage.breakdown.resource.toFixed(1)}GB
            </span>
            <span className="quota-remaining quota-remaining-orange">
              剩余 {storageRemaining.toFixed(1)} GB
            </span>
          </div>
        </div>

        {/* 形象生成 & 声音克隆（两列布局） */}
        <div className="quota-grid">
          {/* 形象生成 */}
          <div className="quota-item">
            <div className="quota-item-header">
              <span className="quota-label">
                <span className="quota-icon">🎭</span>
                形象生成
              </span>
              <span className="quota-value quota-value-purple">
                {figureGeneration.used} / {figureGeneration.total} 次
              </span>
            </div>

            {/* 进度条 */}
            <div className="progress-bar">
              <div
                className="progress-fill progress-fill-purple"
                style={{ width: `${figurePercentage}%` }}
              />
            </div>

            {/* 剩余次数 */}
            <div className="quota-detail">
              <span></span>
              <span className="quota-remaining quota-remaining-purple">
                剩余 {figureRemaining} 次
              </span>
            </div>
          </div>

          {/* 声音克隆 */}
          <div className="quota-item">
            <div className="quota-item-header">
              <span className="quota-label">
                <span className="quota-icon">🎙️</span>
                声音克隆
              </span>
              <span className="quota-value quota-value-pink">
                {voiceCloning.used} / {voiceCloning.total} 次
              </span>
            </div>

            {/* 进度条 */}
            <div className="progress-bar">
              <div
                className="progress-fill progress-fill-pink"
                style={{ width: `${voicePercentage}%` }}
              />
            </div>

            {/* 剩余次数 */}
            <div className="quota-detail">
              <span></span>
              <span className="quota-remaining quota-remaining-pink">
                剩余 {voiceRemaining} 次
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuotaPanel;
