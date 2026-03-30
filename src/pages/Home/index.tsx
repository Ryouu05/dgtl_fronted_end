/**
 * HomePage - 用户PC端首页（个人工作台）
 *
 * @description 展示用户个人数据统计、趋势分析、快捷操作和剩余额度
 * @author 浮浮酱
 * @date 2026-03-25
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import StatCard from './components/StatCard';
import TrendChart from './components/TrendChart';
import QuickActionButton from './components/QuickActionButton';
import QuotaPanel from './components/QuotaPanel';
import FormSelect from '@/components/FormSelect';
import {
  fetchStatsData,
  fetchAvatarList,
  fetchTrendData,
  fetchQuotaData,
  formatTime,
  formatNumber
} from './mockData';
import type {
  TimeFilterType,
  AvatarListItem,
  StatsData,
  TrendData,
  QuotaData
} from './types';
import './index.scss';

/**
 * HomePage 组件
 */
const HomePage: React.FC = () => {
  // ==================== 状态管理 ====================

  // 统计数据
  const [statsData, setStatsData] = useState<StatsData | null>(null);

  // 图表筛选
  const [trendTimeFilter, setTrendTimeFilter] = useState<TimeFilterType>('month');
  const [selectedAvatar, setSelectedAvatar] = useState<string>('all');

  // 数字人列表
  const [avatarList, setAvatarList] = useState<AvatarListItem[]>([]);

  // 趋势数据
  const [trendData, setTrendData] = useState<TrendData | null>(null);

  // 额度数据
  const [quotaData, setQuotaData] = useState<QuotaData | null>(null);

  // 刷新状态
  const [lastUpdateTime, setLastUpdateTime] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  // ==================== 数据加载 ====================

  /**
   * 加载统计数据
   */
  const loadStatsData = useCallback(async () => {
    try {
      const data = await fetchStatsData();
      setStatsData(data);
    } catch (error) {
      console.error('加载统计数据失败:', error);
    }
  }, []);

  /**
   * 加载数字人列表
   */
  const loadAvatarList = useCallback(async () => {
    try {
      const list = await fetchAvatarList();
      setAvatarList(list);
    } catch (error) {
      console.error('加载数字人列表失败:', error);
    }
  }, []);

  /**
   * 加载趋势数据
   */
  const loadTrendData = useCallback(async () => {
    try {
      const data = await fetchTrendData(trendTimeFilter, selectedAvatar);
      setTrendData(data);
    } catch (error) {
      console.error('加载趋势数据失败:', error);
    }
  }, [trendTimeFilter, selectedAvatar]);

  /**
   * 加载额度数据
   */
  const loadQuotaData = useCallback(async () => {
    try {
      const data = await fetchQuotaData();
      setQuotaData(data);
    } catch (error) {
      console.error('加载额度数据失败:', error);
    }
  }, []);

  /**
   * 更新最后更新时间
   */
  const updateLastRefreshTime = useCallback(() => {
    const now = new Date();
    setLastUpdateTime(formatTime(now));
  }, []);

  /**
   * 刷新所有数据
   */
  const refreshData = useCallback(async () => {
    setIsRefreshing(true);

    // 并行加载所有数据
    await Promise.all([
      loadStatsData(),
      loadAvatarList(),
      loadTrendData(),
      loadQuotaData()
    ]);

    updateLastRefreshTime();
    setIsRefreshing(false);
  }, [loadStatsData, loadAvatarList, loadTrendData, loadQuotaData, updateLastRefreshTime]);

  /**
   * 手动刷新按钮点击
   */
  const handleRefresh = useCallback(() => {
    refreshData();
  }, [refreshData]);

  /**
   * 时间筛选变化
   */
  const handleTrendTimeFilterChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setTrendTimeFilter(e.target.value as TimeFilterType);
  }, []);

  /**
   * 数字人筛选变化
   */
  const handleAvatarChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedAvatar(e.target.value);
  }, []);

  // ==================== 初始化 ====================

  useEffect(() => {
    // 进入页面时自动加载数据
    refreshData();
  }, [refreshData]);

  // 监听筛选变化，重新加载趋势数据
  useEffect(() => {
    loadTrendData();
  }, [loadTrendData]);

  // ==================== 渲染 ====================

  return (
    <div className="home-page">
      {/* 页面头部（复用 unified.scss 样式） */}
      <div className="page-header">
        <div className="header-left">
          <div className="header-title-group">
            <h1 className="page-title">个人工作台</h1>
            <p className="page-subtitle">管理您的个人工作台</p>
          </div>
        </div>
        <div className="header-actions">
          <span className="refresh-text">最后更新：{lastUpdateTime}</span>
          <button
            className="btn-primary"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <span className={`refresh-icon ${isRefreshing ? 'spinning' : ''}`}>
              🔄
            </span>
            刷新
          </button>
        </div>
      </div>

      {/* 第一行数据卡片（4个） */}
      <div className="stats-grid-row-1">
        <StatCard
          type="avatar"
          value={statsData?.avatarCount || 0}
          todayChange={statsData?.todayInteractions || 0}
        />
        <StatCard
          type="figure"
          value={statsData?.figureCount || 0}
          todayChange={1}
        />
        <StatCard
          type="background"
          value={statsData?.backgroundCount || 0}
          todayChange={3}
        />
        <StatCard
          type="voice"
          value={statsData?.voiceCount || 0}
          todayChange={0}
        />
      </div>

      {/* 第二行数据卡片（3个） */}
      <div className="stats-grid-row-2">
        <StatCard
          type="knowledge"
          value={statsData?.knowledgeCount || 0}
          detail="文档15 · 问答10"
        />
        <StatCard
          type="resource"
          value={statsData?.resourceCount || 0}
          detail="视频20 · 文档15 · 3D8"
        />
        <StatCard
          type="interaction"
          value={formatNumber(statsData?.totalInteractions || 0)}
          todayChange={statsData?.todayInteractions || 0}
        />
      </div>

      {/* 趋势图表 */}
      <div className="chart-card">
        <div className="chart-card-header">
          <h3 className="chart-card-title">📈 数字人使用趋势</h3>
          <div className="chart-card-filters">
            <FormSelect value={trendTimeFilter} onChange={handleTrendTimeFilterChange}>
              <option value="day">按日</option>
              <option value="month">按月</option>
              <option value="year">按年</option>
              <option value="custom">自定义</option>
            </FormSelect>
            <FormSelect value={selectedAvatar} onChange={handleAvatarChange}>
              <option value="all">全部数字人</option>
              {avatarList.map(avatar => (
                <option key={avatar.id} value={avatar.id}>
                  {avatar.name}
                </option>
              ))}
            </FormSelect>
          </div>
        </div>
        <div className="chart-container">
          <TrendChart data={trendData} />
        </div>
      </div>

      {/* 快捷操作 */}
      <div className="quick-actions-card">
        <div className="quick-actions-header">
          <h3 className="quick-actions-title">快捷入口</h3>
        </div>
        <div className="quick-actions">
          <QuickActionButton icon="🤖" label="创建数字人" to="/figure/add" />
          <QuickActionButton icon="🎨" label="创建形象" to="/avatar/add" />
          <QuickActionButton icon="🎬" label="创建背景" to="/background/add" />
          <QuickActionButton icon="🎙️" label="声音克隆" to="/voice/add" />
          <QuickActionButton icon="📚" label="知识库" to="/knowledge/add" />
          <QuickActionButton icon="📤" label="上传资源" to="/resource-library/add" />
        </div>
      </div>

      {/* 剩余额度 */}
      <div className="quota-section">
        <QuotaPanel data={quotaData} />
      </div>
    </div>
  );
};

export default HomePage;
