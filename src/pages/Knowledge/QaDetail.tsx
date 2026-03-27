import { useState, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { GetQAKnowledge, GetQAKnowledgeItemList, SaveQAItem, UpdateQAItem, RemoveQAItem } from '@/api/knowledge';
import './QaDetail.scss';

interface QaPair {
  id: string;
  question: string;
  answer: string;
}

interface QaKnowledge {
  id: string;
  name: string;
  qaCount: number;
  status: 'enabled' | 'disabled';
  updateTime: string;
  description?: string;
  isSystem?: boolean;
}

export default function QaDetail() {
  const { id } = useParams<{ id: string }>();
  const [kb, setKb] = useState<QaKnowledge | null>(null);
  const [loading, setLoading] = useState(true);

  const [searchKeyword, setSearchKeyword] = useState('');
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');

  // 从API获取知识库详情和问答列表
  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;

      setLoading(true);
      try {
        console.log('===== 获取问答知识库详情和问答列表 =====');
        console.log('知识库ID:', id);

        // 同时获取知识库详情和问答列表
        const [kbRes, itemsRes] = await Promise.all([
          GetQAKnowledge({ id }) as any,
          GetQAKnowledgeItemList({ id, page: 1, pageSize: 1000 }) as any
        ]);

        console.log('知识库详情响应:', kbRes);
        console.log('问答列表响应:', itemsRes);

        // 处理知识库详情
        if (kbRes?.code === 200 && kbRes?.result) {
          const data = kbRes.result;
          const kbDetail: QaKnowledge = {
            id: data.id || data.Id || '',
            name: data.name || data.Name || '',
            qaCount: data.ItemCount || data.itemCount || 0,
            status: (data.Status === 1 || data.status === 1) ? 'enabled' : 'disabled',
            updateTime: data.CreateAt || data.createAt || data.updateTime || '-',
            description: data.description || data.Description || '',
            isSystem: data.isSystem === true || data.isSystem === 1
          };

          console.log('知识库详情:', kbDetail);
          setKb(kbDetail);
        } else {
          console.error('获取知识库详情失败:', kbRes?.message);
          console.error('完整响应:', kbRes);
          setKb(null); // 设置为null，触发"知识库不存在"提示
        }

        // 处理问答列表
        if (itemsRes?.code === 200 && itemsRes?.result) {
          let items = itemsRes.result.records || itemsRes.result.list || itemsRes.result || [];
          if (!Array.isArray(items)) {
            console.warn('问答列表不是数组，转为空数组:', items);
            items = [];
          }

          const qaList: QaPair[] = items.map((item: any) => ({
            id: item.id || item.Id || '',
            question: item.question || item.Question || '',
            answer: item.answer || item.Answer || ''
          }));

          console.log('问答列表:', qaList);
          setQaPairs(qaList);
        } else {
          console.error('获取问答列表失败:', itemsRes?.message);
          setQaPairs([]);
        }
      } catch (error) {
        console.error('获取数据异常:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

  // 问答列表
  const [qaPairs, setQaPairs] = useState<QaPair[]>([]);

  // 编辑弹窗状态
  const [showModal, setShowModal] = useState(false);
  const [editingPair, setEditingPair] = useState<QaPair | null>(null);
  const [modalQuestion, setModalQuestion] = useState('');
  const [modalAnswer, setModalAnswer] = useState('');
  const [saving, setSaving] = useState(false);

  // 删除确认弹窗
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePairId, setDeletePairId] = useState<string | null>(null);

  const showToastMessage = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), 3000);
  };

  const filteredPairs = qaPairs.filter(pair => {
    if (!searchKeyword) return true;
    const keyword = searchKeyword.toLowerCase();
    return pair.question.toLowerCase().includes(keyword) || pair.answer.toLowerCase().includes(keyword);
  });

  // 新增问答
  const handleAdd = () => {
    setEditingPair(null);
    setModalQuestion('');
    setModalAnswer('');
    setShowModal(true);
  };

  // 编辑问答
  const handleEdit = (pair: QaPair) => {
    setEditingPair(pair);
    setModalQuestion(pair.question);
    setModalAnswer(pair.answer);
    setShowModal(true);
  };

  // 保存问答
  const handleSave = async () => {
    if (!modalQuestion.trim() || !modalAnswer.trim()) {
      showToastMessage('请填写完整的问题和答案', 'error');
      return;
    }

    if (!id) return;

    setSaving(true);
    try {
      if (editingPair) {
        // 更新问答
        console.log('===== 更新问答 =====');
        const res = await UpdateQAItem({
          id: editingPair.id,
          kbId: id,
          question: modalQuestion,
          answer: modalAnswer
        }) as any;

        if (res?.code === 200) {
          // 更新本地列表
          setQaPairs(prev => prev.map(p =>
            p.id === editingPair.id ? { ...p, question: modalQuestion, answer: modalAnswer } : p
          ));
          showToastMessage('问答修改成功', 'success');
          setShowModal(false);
        } else {
          showToastMessage(res?.message || '修改失败', 'error');
        }
      } else {
        // 新增问答
        console.log('===== 新增问答 =====');
        const res = await SaveQAItem({
          kbId: id,
          question: modalQuestion,
          answer: modalAnswer
        }) as any;

        if (res?.code === 200) {
          // 重新加载列表
          const itemsRes = await GetQAKnowledgeItemList({ id, page: 1, pageSize: 1000 }) as any;
          if (itemsRes?.code === 200 && itemsRes?.result) {
            let items = itemsRes.result.records || itemsRes.result.list || itemsRes.result || [];
            if (!Array.isArray(items)) {
              items = [];
            }

            const qaList: QaPair[] = items.map((item: any) => ({
              id: item.id || item.Id || '',
              question: item.question || item.Question || '',
              answer: item.answer || item.Answer || ''
            }));

            setQaPairs(qaList);
          }
          showToastMessage('问答添加成功', 'success');
          setShowModal(false);
        } else {
          showToastMessage(res?.message || '添加失败', 'error');
        }
      }
    } catch (error) {
      console.error('保存问答失败:', error);
      showToastMessage('保存失败，请重试', 'error');
    } finally {
      setSaving(false);
    }
  };

  // 删除问答
  const handleDelete = (id: string) => {
    setDeletePairId(id);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deletePairId) return;

    try {
      console.log('===== 删除问答 =====');
      console.log('问答ID:', deletePairId);

      const res = await RemoveQAItem({ id: deletePairId }) as any;

      if (res?.code === 200) {
        // 重新加载列表
        if (id) {
          const itemsRes = await GetQAKnowledgeItemList({ id, page: 1, pageSize: 1000 }) as any;
          if (itemsRes?.code === 200 && itemsRes?.result) {
            let items = itemsRes.result.records || itemsRes.result.list || itemsRes.result || [];
            if (!Array.isArray(items)) {
              items = [];
            }

            const qaList: QaPair[] = items.map((item: any) => ({
              id: item.id || item.Id || '',
              question: item.question || item.Question || '',
              answer: item.answer || item.Answer || ''
            }));

            setQaPairs(qaList);
          }
        }
        showToastMessage('问答删除成功', 'success');
      } else {
        showToastMessage(res?.message || '删除失败', 'error');
      }
    } catch (error) {
      console.error('删除问答失败:', error);
      showToastMessage('删除失败，请重试', 'error');
    } finally {
      setShowDeleteModal(false);
      setDeletePairId(null);
    }
  };

  if (loading) {
    return (
      <div className="qa-detail-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  if (!kb) {
    return (
      <div className="qa-detail-page">
        <div className="page-header">
          <Link to="/knowledge/qa" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">知识库不存在</h1>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="qa-detail-page">
      {/* Toast */}
      {showToast && (
        <div className={`toast toast-${toastType}`}>{toastMessage}</div>
      )}

      {/* 页面标题 */}
      <div className="page-header">
        <div className="header-left">
          <Link to="/knowledge/qa" className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">{kb.name}</h1>
            <p className="page-subtitle">共 {qaPairs.length} 条问答 · 更新于 {kb.updateTime}</p>
          </div>
        </div>
        <button className="btn-primary" onClick={handleAdd}>
          <i className="fas fa-plus"></i> 新增问答
        </button>
      </div>

      {/* 搜索栏 */}
      <div className="toolbar">
        <div className="search-wrapper">
          <input
            type="text"
            placeholder="搜索问题或答案..."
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
        <span className="result-count">
          {searchKeyword ? `找到 ${filteredPairs.length} 条结果` : `共 ${qaPairs.length} 条`}
        </span>
      </div>

      {/* 问答列表 */}
      <div className="qa-list">
        {filteredPairs.length === 0 ? (
          <div className="empty-state">
            <i className="fas fa-inbox empty-icon"></i>
            <p className="empty-text">{searchKeyword ? '未找到匹配的问答' : '暂无问答数据'}</p>
          </div>
        ) : (
          filteredPairs.map((pair, index) => (
            <div key={pair.id} className="qa-item">
              <div className="qa-item-number">{index + 1}</div>
              <div className="qa-item-content">
                <div className="qa-question">
                  <span className="qa-tag">Q</span>
                  <span className="qa-text">{pair.question}</span>
                </div>
                <div className="qa-answer">
                  <span className="qa-tag qa-tag-a">A</span>
                  <span className="qa-text">{pair.answer}</span>
                </div>
              </div>
              <div className="qa-item-actions">
                <button className="action-btn edit-btn" onClick={() => handleEdit(pair)} title="编辑">
                  <i className="fas fa-edit"></i>
                </button>
                <button className="action-btn delete-btn" onClick={() => handleDelete(pair.id)} title="删除">
                  <i className="fas fa-trash"></i>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* 新增/编辑弹窗 */}
      {showModal && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">{editingPair ? '编辑问答' : '新增问答'}</h3>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">问题 <span className="required">*</span></label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="请输入问题"
                  value={modalQuestion}
                  onChange={(e) => setModalQuestion(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">答案 <span className="required">*</span></label>
                <textarea
                  className="form-textarea"
                  placeholder="请输入答案"
                  rows={4}
                  value={modalAnswer}
                  onChange={(e) => setModalAnswer(e.target.value)}
                />
              </div>
            </div>
            <div className="modal-buttons">
              <button className="btn-cancel" onClick={() => setShowModal(false)} disabled={saving}>取消</button>
              <button className="btn-save" onClick={handleSave} disabled={saving}>
                {saving ? (
                  <>
                    <i className="fas fa-spinner fa-spin"></i> 保存中...
                  </>
                ) : (
                  '保存'
                )}
              </button>
            </div>
          </div>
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
            <p className="modal-text">确定要删除该问答吗？此操作不可恢复。</p>
            <div className="modal-buttons">
              <button className="btn-cancel" onClick={() => setShowDeleteModal(false)}>取消</button>
              <button className="btn-danger" onClick={confirmDelete}>确认删除</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
