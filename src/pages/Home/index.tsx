import React, { useCallback, useEffect, useRef, useState } from 'react';
import FormSelect from '@/components/FormSelect';
import {
  createEmptyHomeStatsViewData,
  createEmptyHomeTrendViewData,
  fetchHomeBaseViewData,
  fetchHomeTrendViewData,
  formatHomeNumber,
  formatHomeTime,
} from '@/services/home.service';
import QuickActionButton from '@/pages/Home/components/QuickActionButton';
import QuotaPanel from '@/pages/Home/components/QuotaPanel';
import StatCard from '@/pages/Home/components/StatCard';
import TrendChart from '@/pages/Home/components/TrendChart';
import type { AvatarListItem, QuotaData, StatsData, TimeFilterType, TrendData } from '@/types/home.types';
import './index.scss';

const INITIAL_TREND_TIME_FILTER: TimeFilterType = 'month';
const INITIAL_AVATAR_ID = 'all';

const HomePage: React.FC = () => {
  const [statsData, setStatsData] = useState<StatsData>(createEmptyHomeStatsViewData());
  const [trendTimeFilter, setTrendTimeFilter] = useState<TimeFilterType>(INITIAL_TREND_TIME_FILTER);
  const [selectedAvatar, setSelectedAvatar] = useState<string>(INITIAL_AVATAR_ID);
  const [avatarList, setAvatarList] = useState<AvatarListItem[]>([]);
  const [trendData, setTrendData] = useState<TrendData | null>(null);
  const [quotaData, setQuotaData] = useState<QuotaData | null>(null);
  const [lastUpdateTime, setLastUpdateTime] = useState<string>('');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const hasInitializedRef = useRef(false);

  const updateLastRefreshTime = useCallback(() => {
    setLastUpdateTime(formatHomeTime(new Date()));
  }, []);

  const applyBaseData = useCallback((data: Awaited<ReturnType<typeof fetchHomeBaseViewData>>) => {
    setStatsData(data.statsData);
    setAvatarList(data.avatarList);
    setQuotaData(data.quotaData);
  }, []);

  const refreshData = useCallback(async () => {
    setIsRefreshing(true);

    try {
      const [baseData, nextTrendData] = await Promise.all([
        fetchHomeBaseViewData(),
        fetchHomeTrendViewData({
          timeType: trendTimeFilter,
          avatarId: selectedAvatar,
        }),
      ]);

      applyBaseData(baseData);
      setTrendData(nextTrendData);
      updateLastRefreshTime();
    } catch (error) {
      console.error('刷新个人工作台数据失败:', error);
      setTrendData(createEmptyHomeTrendViewData());
    } finally {
      setIsRefreshing(false);
    }
  }, [applyBaseData, selectedAvatar, trendTimeFilter, updateLastRefreshTime]);

  const handleRefresh = useCallback(() => {
    void refreshData();
  }, [refreshData]);

  const handleTrendTimeFilterChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setTrendTimeFilter(e.target.value as TimeFilterType);
  }, []);

  const handleAvatarChange = useCallback((e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedAvatar(e.target.value);
  }, []);

  useEffect(() => {
    let mounted = true;

    const initialize = async () => {
      setIsRefreshing(true);

      try {
        const [baseData, nextTrendData] = await Promise.all([
          fetchHomeBaseViewData(),
          fetchHomeTrendViewData({
            timeType: INITIAL_TREND_TIME_FILTER,
            avatarId: INITIAL_AVATAR_ID,
          }),
        ]);

        if (!mounted) {
          return;
        }

        applyBaseData(baseData);
        setTrendData(nextTrendData);
        updateLastRefreshTime();
      } catch (error) {
        console.error('加载个人工作台数据失败:', error);
        if (mounted) {
          setTrendData(createEmptyHomeTrendViewData());
        }
      } finally {
        if (mounted) {
          hasInitializedRef.current = true;
          setIsRefreshing(false);
        }
      }
    };

    void initialize();

    return () => {
      mounted = false;
    };
  }, [applyBaseData, updateLastRefreshTime]);

  useEffect(() => {
    if (!hasInitializedRef.current) {
      return;
    }

    let mounted = true;

    const loadTrendData = async () => {
      try {
        const nextTrendData = await fetchHomeTrendViewData({
          timeType: trendTimeFilter,
          avatarId: selectedAvatar,
        });

        if (mounted) {
          setTrendData(nextTrendData);
        }
      } catch (error) {
        console.error('加载趋势数据失败:', error);
        if (mounted) {
          setTrendData(createEmptyHomeTrendViewData());
        }
      }
    };

    void loadTrendData();

    return () => {
      mounted = false;
    };
  }, [selectedAvatar, trendTimeFilter]);

  return (
    <div className="home-page">
      <div className="page-header">
        <div className="header-left">
          <div className="header-title-group">
            <h1 className="page-title">个人工作台</h1>
            <p className="page-subtitle">管理您的个人工作台</p>
          </div>
        </div>
        <div className="header-actions">
          <span className="refresh-text">最后更新：{lastUpdateTime}</span>
          <button className="btn-primary" onClick={handleRefresh} disabled={isRefreshing}>
            <span className={`refresh-icon ${isRefreshing ? 'spinning' : ''}`}>
              <i className="fas fa-rotate-right"></i>
            </span>
            刷新
          </button>
        </div>
      </div>

      <div className="stats-grid-row-1">
        <StatCard type="avatar" value={statsData.avatarCount} todayChange={statsData.todayInteractions} />
        <StatCard type="figure" value={statsData.figureCount} />
        <StatCard type="background" value={statsData.backgroundCount} />
        <StatCard type="voice" value={statsData.voiceCount} />
      </div>

      <div className="stats-grid-row-2">
        <StatCard type="knowledge" value={statsData.knowledgeCount} detail={statsData.knowledgeDetail} />
        <StatCard type="resource" value={statsData.resourceCount} detail={statsData.resourceDetail} />
        <StatCard type="interaction" value={formatHomeNumber(statsData.totalInteractions)} todayChange={statsData.todayInteractions} />
      </div>

      <div className="chart-card">
        <div className="chart-card-header">
          <h3 className="chart-card-title">数字人使用趋势</h3>
          <div className="chart-card-filters">
            <FormSelect value={trendTimeFilter} onChange={handleTrendTimeFilterChange}>
              <option value="day">按日</option>
              <option value="month">按月</option>
              <option value="year">按年</option>
              <option value="custom">自定义</option>
            </FormSelect>
            <FormSelect value={selectedAvatar} onChange={handleAvatarChange}>
              <option value="all">全部数字人</option>
              {avatarList.map((avatar) => (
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

      <div className="quick-actions-card">
        <div className="quick-actions-header">
          <h3 className="quick-actions-title">快捷入口</h3>
        </div>
        <div className="quick-actions">
          <QuickActionButton icon="fas fa-user-tie" label="创建数字人" to="/figure/add" />
          <QuickActionButton icon="fas fa-user-astronaut" label="创建形象" to="/avatar/add" />
          <QuickActionButton icon="fas fa-image" label="创建背景" to="/background/add" />
          <QuickActionButton icon="fas fa-microphone-lines" label="创建声音克隆" to="/voice/add" />
          <QuickActionButton icon="fas fa-book-open" label="创建知识库" to="/knowledge/add" />
          <QuickActionButton icon="fas fa-folder-open" label="上传资源" to="/resource-library/add" />
        </div>
      </div>

      <div className="quota-section">
        <QuotaPanel data={quotaData} />
      </div>
    </div>
  );
};

export default HomePage;
