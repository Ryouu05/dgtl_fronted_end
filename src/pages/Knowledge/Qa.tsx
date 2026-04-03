import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import { GetQAKnowledgeList, RemoveQAKnowledge, ToggleQAKnowledgeStatus } from '@/api/knowledge';
import { useToast } from '@/hooks/useToast';
import { isAdmin } from '@/utils/auth';
import { canManageResource } from '@/utils/resourcePermission';
import './Qa.scss';

interface QaKnowledge {
  id: string;
  name: string;
  qaCount: number;
  status: 'enabled' | 'disabled';
  updateTime: string;
  userId?: string | null;
}

const formatDateTime = (raw: unknown): string => {
  if (raw === null || raw === undefined || raw === '') {
    return '-';
  }
  const num = Number(raw);
  if (!Number.isNaN(num) && num > 0) {
    return new Date(num).toLocaleString('zh-CN');
  }
  if (typeof raw === 'string') {
    return raw;
  }
  return '-';
};

export default function QaKnowledge() {
  const { show } = useToast();
  const [searchParams] = useSearchParams();
  const fromParam = searchParams.get('from') || 'system';

  const [currentTab, setCurrentTab] = useState<'system' | 'mine'>(fromParam as 'system' | 'mine');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteKbId, setDeleteKbId] = useState<string | null>(null);
  const [knowledgeList, setKnowledgeList] = useState<QaKnowledge[]>([]);
  const [loading, setLoading] = useState(false);

  // 根据角色确定标签名称
  const tabLabels = isAdmin()
    ? { system: '系统知识库', mine: '用户知识库' }
    : { system: '公共知识库', mine: '我的知识库' };

  // 根据角色和当前标签页确定页面标题和副标题
  const pageTitle = isAdmin()
    ? '问答知识库管理'
    : currentTab === 'system'
      ? '公共问答知识库'
      : '我的问答知识库';
  const pageSubtitle = isAdmin()
    ? '管理系统和用户创建的问答知识库'
    : currentTab === 'system'
      ? '管理公共问答知识库'
      : '管理我的问答知识库';

  // 加载问答知识库列表
  const fetchKnowledgeList = async () => {
    setLoading(true);
    try {
      const res = await GetQAKnowledgeList({ tab: currentTab }) as any;
      console.log('问答知识库列表:', res);

      if (res?.code === 200) {
        // 确保 records 是数组
        let records = res?.result?.records || res?.result?.list || res?.result || [];
        if (!Array.isArray(records)) {
          console.warn('records 不是数组，转为空数组:', records);
          records = [];
        }

        const list = records.map((item: any) => {
          // 处理嵌套的 BaseEntity 结构
          const id = item.Id || item.id || item.baseEntity?.id || '';
          const name = item.Name || item.name || item.baseEntity?.name || '';
          const updateTimeRaw =
            item.UpdateAt ||
            item.updateAt ||
            item.UpdateTime ||
            item.updateTime ||
            item.CreateAt ||
            item.createAt ||
            item.CreateTime ||
            item.createTime ||
            item.baseEntity?.updateAt ||
            item.baseEntity?.updateTime ||
            item.baseEntity?.createAt ||
            item.baseEntity?.createTime;
          const userId = item.UserId || item.userId || null;
          const qaCount = item.QaCount ?? item.qaCount ?? item.ItemCount ?? item.itemCount ?? 0;

          return {
            id: id,
            name: name,
            qaCount: Number(qaCount) || 0,
            status: (item.Status === 1 || item.status === 1) ? 'enabled' : 'disabled',
            updateTime: formatDateTime(updateTimeRaw),
            userId: userId
          };
        });

        // 根据当前tab筛选：system显示userId为空的公共资源，mine显示userId非空的用户资源
        const filteredList = list.filter((item) => {
          if (currentTab === 'system') {
            return !item.userId;
          } else {
            return !!item.userId;
          }
        });

        console.log('筛选后列表:', filteredList);
        setKnowledgeList(filteredList);
      }
    } catch (error) {
      console.error('获取问答知识库列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKnowledgeList();
  }, [currentTab]);

  // 页面可见性变化时刷新
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchKnowledgeList();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  const getFilteredKnowledge = (): QaKnowledge[] => {
    return knowledgeList.filter(kb => {
      const matchKeyword = !searchKeyword ||
        kb.name.toLowerCase().includes(searchKeyword.toLowerCase());
      const matchStatus = !statusFilter || kb.status === statusFilter;
      return matchKeyword && matchStatus;
    });
  };

  const handleDelete = (id: string) => {
    setDeleteKbId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteKbId) return;

    try {
      const res = await RemoveQAKnowledge({ id: deleteKbId }) as any;
      if (res?.code === 200) {
        console.log('删除成功');
        // 刷新列表
        await fetchKnowledgeList();
      } else {
        console.error('删除失败:', res?.message);
      }
    } catch (error) {
      console.error('删除失败:', error);
    } finally {
      setShowDeleteModal(false);
      setDeleteKbId(null);
    }
  };

  const handleToggleStatus = async (id: string) => {
    // 切换启用/禁用状态（仅管理员可操作）
    const item = knowledgeList.find(kb => kb.id === id);
    if (!item) return;

    try {
      console.log('===== 切换问答知识库状态 =====');
      console.log('知识库ID:', id, '当前状态:', item.status);

      const newStatus = item.status === 'enabled' ? 2 : 1;
      const res = await ToggleQAKnowledgeStatus({ id, status: newStatus }) as any;

      if (res?.code === 200) {
        // 重新加载列表
        await fetchKnowledgeList();
        console.log(`✓ 问答知识库 ${id} 状态已更新`);
      } else {
        console.error('切换状态失败:', res?.message);
        show(res?.message || '切换状态失败', { type: 'error' });
      }
    } catch (error) {
      console.error('切换状态异常:', error);
      show('切换状态失败，请重试', { type: 'error' });
    }
  };

  return (
    <div className="qa-kb-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-left">
          <Link to="/knowledge" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">{pageTitle}</h1>
            <p className="page-subtitle">{pageSubtitle}</p>
          </div>
        </div>
        <Link to="/knowledge/add?type=qa" className="btn-primary">
          <i className="fas fa-plus"></i> 新增知识库
        </Link>
      </div>

      {/* 标签页切换 */}
      <div className="tab-container">
        <button
          className={`tab-button ${currentTab === 'system' ? 'active' : ''}`}
          onClick={() => setCurrentTab('system')}
        >
          {tabLabels.system}
        </button>
        <button
          className={`tab-button ${currentTab === 'mine' ? 'active' : ''}`}
          onClick={() => setCurrentTab('mine')}
        >
          {tabLabels.mine}
        </button>
      </div>

      {/* 操作栏 */}
      <div className="toolbar">
        <div className="search-wrapper">
          <input
            type="text"
            placeholder="搜索知识库..."
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            className="search-input"
          />
          {searchKeyword && (
            <button
              type="button"
              className="search-clear-btn"
              onClick={() => setSearchKeyword('')}
              aria-label="清空搜索"
              title="清空"
            >
              <i className="fas fa-times"></i>
            </button>
          )}
          <button className="search-btn">
            <i className="fas fa-search"></i>
          </button>
        </div>
        <FormSelect
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="toolbar-filter-select"
        >
          <option value="">全部状态</option>
          <option value="enabled">已启用</option>
          <option value="disabled">已禁用</option>
        </FormSelect>
      </div>

      {/* 知识库卡片网格 */}
      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      ) : (
        <div className="kb-grid">
          {getFilteredKnowledge().map(kb => {
            const canManageKnowledge = canManageResource(kb.userId);
            return (
          <div key={kb.id} className="kb-card">
            <div className="kb-card-header">
              <div className="kb-icon">
                <i className="fas fa-comments"></i>
              </div>
              <div className="kb-header-info">
                <h3 className="kb-name">{kb.name}</h3>
                <span className={`kb-status-badge ${kb.status === 'enabled' ? 'status-enabled' : 'status-disabled'}`}>
                  {kb.status === 'enabled' ? '已启用' : '已禁用'}
                </span>
              </div>
            </div>
            <div className="kb-card-body">
              <div className="kb-stats">
                <div className="kb-stat">
                  <span className="stat-icon">
                    <i className="fas fa-question-circle"></i>
                  </span>
                  <div className="stat-info">
                    <span className="stat-value">{kb.qaCount}</span>
                    <span className="stat-label">问答</span>
                  </div>
                </div>
                <div className="kb-stat">
                  <span className="stat-icon">
                    <i className="fas fa-clock"></i>
                  </span>
                  <div className="stat-info">
                    <span className="stat-value">{kb.updateTime}</span>
                    <span className="stat-label">更新时间</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="kb-card-actions">
              <Link to={`/knowledge/qa/${kb.id}`} className="action-btn view-btn">
                <i className="fas fa-list-ul"></i> 查看问答
              </Link>
              <div className="action-group">
                {isAdmin() && (
                  <button
                    onClick={() => handleToggleStatus(kb.id)}
                    className={`action-btn icon-btn toggle-btn ${kb.status === 'enabled' ? 'toggle-enabled' : 'toggle-disabled'}`}
                    title={kb.status === 'enabled' ? '点击禁用' : '点击启用'}
                  >
                    <i className={`fas fa-${kb.status === 'enabled' ? 'toggle-on' : 'toggle-off'}`}></i>
                  </button>
                )}
                {canManageKnowledge && (
                  <button
                    onClick={() => handleDelete(kb.id)}
                    className="action-btn icon-btn delete-btn"
                  >
                    <i className="fas fa-trash"></i>
                  </button>
                )}
              </div>
            </div>
          </div>
        );
          })}
        </div>
      )}

      {/* 删除确认弹窗 */}
      {showDeleteModal && (
        <div className="modal-backdrop" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title-row">
              <i className="fas fa-exclamation-triangle warning-icon"></i>
              <h3 className="modal-title">确认删除</h3>
            </div>
            <p className="modal-text">确定要删除该知识库吗？此操作不可恢复。</p>
            <div className="modal-buttons">
              <button
                className="btn-cancel"
                onClick={() => setShowDeleteModal(false)}
              >
                取消
              </button>
              <button className="btn-danger" onClick={confirmDelete}>
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
