import { useState } from 'react';
import { Link } from 'react-router-dom';
import FormSelect from '@/components/FormSelect';
import Confirm from '@/components/Confirm';
import './Figure.scss';

interface Figure {
  id: number;
  name: string;
  gender: string;
  description: string;
  status: 'enabled' | 'disabled';
  isSystem: boolean;
  createType: 'ai' | 'upload'; // 创建方式
}

export default function FigureList() {
  const [currentTab, setCurrentTab] = useState<'system' | 'mine'>('system');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [deleteFigureId, setDeleteFigureId] = useState<number | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // 获取用户角色
  const userRole = localStorage.getItem('userRole') || 'user';

  // 根据角色确定标签名称
  const tabLabels = userRole === 'admin'
    ? { system: '系统形象', mine: '用户形象' }
    : { system: '公共形象', mine: '我的形象' };

  // 模拟数据
  const systemFigures: Figure[] = [
    { id: 1, name: '客服小艾', gender: '女', description: '专业客服形象', status: 'enabled', isSystem: true, createType: 'ai' },
    { id: 2, name: '商务男士', gender: '男', description: '商务场合专用', status: 'enabled', isSystem: true, createType: 'ai' },
    { id: 3, name: '讲师王老师', gender: '男', description: '培训讲师形象', status: 'enabled', isSystem: true, createType: 'upload' },
    { id: 4, name: '导购小李', gender: '女', description: '购物导购形象', status: 'disabled', isSystem: true, createType: 'ai' },
    { id: 5, name: '古风孔子', gender: '男', description: '古代人物形象', status: 'enabled', isSystem: true, createType: 'upload' },
  ];

  const myFigures: Figure[] = [
    { id: 6, name: '自定义形象1', gender: '女', description: '用户自定义', status: 'enabled', isSystem: false, createType: 'ai' },
    { id: 7, name: '自定义形象2', gender: '男', description: '用户自定义', status: 'enabled', isSystem: false, createType: 'upload' },
  ];

  const getFilteredFigures = (): Figure[] => {
    const data = currentTab === 'system' ? systemFigures : myFigures;
    return data.filter(figure => {
      const matchKeyword = !searchKeyword ||
        figure.name.toLowerCase().includes(searchKeyword.toLowerCase()) ||
        figure.description.toLowerCase().includes(searchKeyword.toLowerCase());
      const matchStatus = !statusFilter || figure.status === statusFilter;
      return matchKeyword && matchStatus;
    });
  };

  const handleDelete = (id: number) => {
    setDeleteFigureId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = () => {
    // 模拟删除操作
    setShowDeleteModal(false);
    setDeleteFigureId(null);
    // 这里可以添加实际的删除逻辑和toast提示
  };

  const renderFigureCard = (figure: Figure) => (
    <div key={figure.id} className="figure-card">
      <div className="figure-preview">
        <i className="fas fa-user figure-icon"></i>
      </div>
      <div className="figure-details">
        <div className="figure-title-row">
          <h3 className="figure-name">{figure.name}</h3>
          <span className={`figure-status-badge ${figure.status === 'enabled' ? 'status-enabled' : 'status-disabled'}`}>
            {figure.status === 'enabled' ? '已启用' : '已禁用'}
          </span>
        </div>
        <p className="figure-desc">{figure.gender}性 · {figure.description}</p>
        <div className="figure-meta-info">
          <span className={`create-type-badge ${figure.createType === 'ai' ? 'create-ai' : 'create-upload'}`}>
            <i className={`fas ${figure.createType === 'ai' ? 'fa-robot' : 'fa-upload'}`}></i>
            {figure.createType === 'ai' ? 'AI生成' : '上传文件'}
          </span>
        </div>
        <div className="figure-card-actions">
          <Link to={`/figure/edit/${figure.id}`} className="action-btn" title="编辑">
            <i className="fas fa-edit"></i>
          </Link>
          {(userRole === 'admin' || !figure.isSystem) && (
            <button
              onClick={() => handleDelete(figure.id)}
              className="action-btn delete-btn"
              title="删除"
            >
              <i className="fas fa-trash"></i>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="figure-page">
      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-title-group">
          <h1 className="page-title">形象管理</h1>
          <p className="page-subtitle">管理系统和用户创建的数字人形象</p>
        </div>
        <Link to="/figure/add" className="btn-primary">
          <i className="fas fa-plus"></i> 新增形象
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
            placeholder="搜索形象..."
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

      {/* 形象卡片网格 */}
      <div className="card-grid">
        {getFilteredFigures().map(renderFigureCard)}
      </div>

      {/* 删除确认弹窗 */}
      <Confirm
        open={showDeleteModal}
        title="确认删除"
        description="确定要删除该形象吗？此操作不可恢复。"
        cancelText="取消"
        confirmText="确认删除"
        variant="danger"
        onCancel={() => {
          setShowDeleteModal(false);
          setDeleteFigureId(null);
        }}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
