import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import { GetBackgroundList, RemoveBackground, ToggleBackgroundStatus } from '@/api/background';
import './Background.scss';

interface Background {
  id: string;
  name: string;
  type: number; // 1=图片, 2=视频
  description: string;
  previewUrl?: string;
  url?: string;
  imageUrl?: string;
  image?: string;
  fileUrl?: string;
  status: number; // 1=启用, 2=禁用
  createTime?: number;
  userId?: string;
  orientation?: string; // horizontal=横版, vertical=竖版
}

export default function BackgroundList() {
  const [currentTab, setCurrentTab] = useState<'system' | 'mine'>('system');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [orientationFilter, setOrientationFilter] = useState<string>('');
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [selectedBackground, setSelectedBackground] = useState<Background | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteBgId, setDeleteBgId] = useState<string | null>(null);
  const [bgData, setBgData] = useState<Background[]>([]);
  const [loading, setLoading] = useState(false);

  // 获取用户角色
  const userRole = localStorage.getItem('userRole') || 'user';

  // 根据角色确定标签名称
  const tabLabels = userRole === 'admin'
    ? { system: '系统背景', mine: '用户背景' }
    : { system: '公共背景', mine: '我的背景' };

  // 根据角色确定页面标题和副标题
  const pageTitle = userRole === 'admin' ? '背景管理' : '我的背景';
  const pageSubtitle = userRole === 'admin'
    ? '管理系统和用户创建的数字人背景'
    : '管理我的数字人背景';

  // 加载背景列表
  useEffect(() => {
    fetchBackgrounds();
  }, [currentTab]);

  const fetchBackgrounds = async () => {
    setLoading(true);
    try {
      console.log('===== 获取背景列表 ======');
      console.log('当前标签页:', currentTab);
      const res = await GetBackgroundList({ tab: currentTab }) as any;
      console.log('背景列表响应:', res);

      if (res?.code === 200 && res?.result) {
        const records = res.result.records || res.result.list || [];
        console.log('背景记录数量:', records.length);
        records.forEach((item: any, index: number) => {
          console.log(`背景 ${index}:`, {
            id: item.id,
            name: item.name,
            previewUrl: item.previewUrl,
            url: item.url,
            imageUrl: item.imageUrl,
            userId: item.userId
          });
        });
        setBgData(records);
      }
    } catch (error) {
      console.error('获取背景列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePreview = (bg: Background) => {
    setSelectedBackground(bg);
    setShowPreviewModal(true);
  };

  const handleDelete = (id: string) => {
    setDeleteBgId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deleteBgId) return;
    try {
      await RemoveBackground({ id: deleteBgId });
      setShowDeleteModal(false);
      setDeleteBgId(null);
      fetchBackgrounds(); // 刷新列表
    } catch (error) {
      console.error('删除失败:', error);
    }
  };

  const handleToggleStatus = async (id: string, currentStatus: number) => {
    try {
      // 切换状态：1=启用 → 2=禁用，2=禁用 → 1=启用
      const newStatus = currentStatus === 1 ? 2 : 1;
      await ToggleBackgroundStatus({ id, status: newStatus });
      fetchBackgrounds(); // 刷新列表
    } catch (error) {
      console.error('切换状态失败:', error);
    }
  };

  const getImageUrl = (bg: Background): string | undefined => {
    // 尝试多种可能的字段名
    const url = bg.previewUrl || bg.url || bg.imageUrl || bg.image || bg.fileUrl;
    console.log('获取图片 URL - 背景ID:', bg.id, '名称:', bg.name, 'URL:', url);

    if (!url) {
      console.warn('背景没有图片 URL:', bg.id, bg.name);
      return undefined;
    }

    // 替换 IP 地址
    const replacedUrl = url.replace(/http:\/\/192\.168\.0\.\d+:\d+/, 'http://192.168.0.40:10002');
    console.log('替换后的 URL:', replacedUrl);
    return replacedUrl;
  };

  const renderBgCard = (bg: Background) => {
    const imageUrl = getImageUrl(bg);
    return (
      <div key={bg.id} className={`bg-card ${bg.status === 1 ? 'status-enabled' : 'status-disabled'}`}>
        <div className="bg-preview" onClick={() => handlePreview(bg)} style={{ cursor: 'pointer' }}>
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={bg.name}
              className="bg-image"
              onLoad={() => console.log('背景图片加载成功:', bg.name, imageUrl)}
              onError={(e) => {
                console.error('背景图片加载失败:', bg.name, imageUrl);
                console.error('图片元素:', e.target);
                (e.target as HTMLImageElement).style.display = 'none';
                const placeholder = (e.target as HTMLElement).parentElement?.querySelector('.bg-placeholder') as HTMLElement;
                if (placeholder) placeholder.style.display = 'flex';
              }}
            />
          ) : null}
          <div className="bg-placeholder" style={{ display: imageUrl ? 'none' : 'flex' }}>
            <i className="fas fa-image"></i>
          </div>
          {bg.type && (
            <div className={`bg-type-badge ${bg.type === 2 ? 'type-video' : 'type-image'}`}>
              <i className={`fas fa-${bg.type === 2 ? 'video' : 'image'}`}></i>
            </div>
          )}
        </div>
        <div className="bg-details">
          <div className="bg-title-row">
            <h3 className="bg-name" title={bg.name}>{bg.name}</h3>
            <span className={`bg-status-badge ${bg.status === 1 ? 'status-enabled' : 'status-disabled'}`}>
              {bg.status === 1 ? '已启用' : '已禁用'}
            </span>
          </div>
          <p className="bg-desc" title={bg.description || ''}>{bg.description || '暂无描述'}</p>
          <div className="bg-card-actions">
            <Link to={`/background/edit/${bg.id}`} className="action-btn btn-secondary" title="编辑">
              <i className="fas fa-edit"></i>
              <span>编辑</span>
            </Link>
            <button
              onClick={() => handleToggleStatus(bg.id, bg.status)}
              className={`action-btn ${bg.status === 1 ? 'btn-warning' : 'btn-success'}`}
              title={bg.status === 1 ? '禁用' : '启用'}
            >
              <i className={`fas fa-${bg.status === 1 ? 'ban' : 'check'}`}></i>
              <span>{bg.status === 1 ? '禁用' : '启用'}</span>
            </button>
            <button
              onClick={() => handleDelete(bg.id)}
              className="action-btn delete-btn"
              title="删除"
            >
              <i className="fas fa-trash"></i>
              <span>删除</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="background-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">{pageTitle}</h1>
          <p className="page-subtitle">{pageSubtitle}</p>
        </div>
        <Link to="/background/add" className="btn-primary">
          <i className="fas fa-plus"></i> 新增背景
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
            placeholder="搜索背景..."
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
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="toolbar-filter-select"
        >
          <option value="">全部类型</option>
          <option value="1">图片</option>
          <option value="2">视频</option>
        </FormSelect>
        <FormSelect
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="toolbar-filter-select"
        >
          <option value="">全部状态</option>
          <option value="1">已启用</option>
          <option value="2">已禁用</option>
        </FormSelect>
        {currentTab === 'system' && (
          <FormSelect
            value={orientationFilter}
            onChange={(e) => setOrientationFilter(e.target.value)}
            className="toolbar-filter-select"
          >
            <option value="">全部方向</option>
            <option value="horizontal">横版</option>
            <option value="vertical">竖版</option>
          </FormSelect>
        )}
      </div>

      {/* 分辨率说明 - 仅在"我的背景"标签页显示 */}
      {currentTab === 'mine' && (
        <div className="resolution-info-box">
          <div className="info-icon">
            <i className="fas fa-info-circle"></i>
          </div>
          <div className="info-content">
            <div className="info-title">分辨率和比例建议</div>
            <div className="info-text">
              <span className="info-item"><strong>横版背景：</strong>推荐比例 16:9，分辨率不低于 1K（1920×1080）</span>
              <span className="info-item"><strong>竖版背景：</strong>推荐比例 3:4，分辨率不低于 1K（1080×1440）</span>
            </div>
          </div>
        </div>
      )}

      {/* 背景卡片网格 */}
      <div className="bg-grid">
        {loading ? (
          <div className="loading-state">
            <i className="fas fa-spinner fa-spin"></i> 加载中...
          </div>
        ) : bgData.length > 0 ? (
          bgData
            .filter(bg => {
              const matchKeyword = !searchKeyword ||
                bg.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
                (bg.description && bg.description.toLowerCase().includes(searchKeyword.toLowerCase()));
              const matchType = !typeFilter || bg.type.toString() === typeFilter;
              const matchStatus = !statusFilter || bg.status.toString() === statusFilter;
              const matchOrientation = !orientationFilter || bg.orientation === orientationFilter;
              return matchKeyword && matchType && matchStatus && matchOrientation;
            })
            .map(renderBgCard)
        ) : (
          <div className="empty-state">
            <div className="empty-icon">
              <i className="fas fa-image"></i>
            </div>
            <p className="empty-text">暂无背景数据</p>
            <p className="empty-hint">点击右上角"新增背景"按钮创建第一个背景</p>
          </div>
        )}
      </div>

      {/* 预览弹窗 */}
      {showPreviewModal && selectedBackground && (
        <div className="modal-backdrop" onClick={() => setShowPreviewModal(false)}>
          <div className="modal-box preview-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{selectedBackground.name}</h3>
              <button onClick={() => setShowPreviewModal(false)} className="modal-close">
                <i className="fas fa-times"></i>
              </button>
            </div>
            <div className="modal-body">
              <div className="preview-large">
                {getImageUrl(selectedBackground) ? (
                  <img
                    src={getImageUrl(selectedBackground)}
                    alt={selectedBackground.name}
                  />
                ) : (
                  <div className="bg-placeholder">
                    <i className="fas fa-image"></i>
                  </div>
                )}
                <span className={`preview-type-badge ${selectedBackground.type === 2 ? 'type-video' : 'type-image'}`}>
                  <i className={`fas fa-${selectedBackground.type === 2 ? 'video' : 'image'}`}></i>
                  {selectedBackground.type === 2 ? '视频' : '图片'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 删除确认弹窗 */}
      <Confirm
        open={showDeleteModal}
        title="确认删除"
        description="确定要删除该背景吗？此操作不可恢复。"
        cancelText="取消"
        confirmText="确认删除"
        variant="danger"
        onCancel={() => {
          setShowDeleteModal(false);
          setDeleteBgId(null);
        }}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
