import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import EmptyState from '@/components/EmptyState';
import { useToast } from '@/hooks/useToast';
import {
  createQaKnowledgeItem,
  deleteQaKnowledgeItem,
  fetchQaKnowledgeDetailViewData,
  updateQaKnowledgeItem,
} from '@/services/knowledge.service';
import type {
  QaKnowledgeDetailItem,
  QaKnowledgePairItem,
} from '@/types/knowledge.types';
import { canManageResource } from '@/utils/resourcePermission';
import './QaDetail.scss';

export default function QaDetail() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { show } = useToast();
  const [kb, setKb] = useState<QaKnowledgeDetailItem | null>(null);
  const [qaPairs, setQaPairs] = useState<QaKnowledgePairItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingPair, setEditingPair] = useState<QaKnowledgePairItem | null>(null);
  const [modalQuestion, setModalQuestion] = useState('');
  const [modalAnswer, setModalAnswer] = useState('');
  const [saving, setSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePairId, setDeletePairId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBatchDeleteModal, setShowBatchDeleteModal] = useState(false);
  const [isAllSelected, setIsAllSelected] = useState(false);
  const fromParam = searchParams.get('from') === 'mine' ? 'mine' : 'system';
  const backToList = `/knowledge/qa?from=${fromParam}`;
  const editPagePath = `/knowledge/edit/${id}?from=${fromParam}&type=qa`;

  const loadData = async (withLoading = false) => {
    if (!id) {
      setKb(null);
      setQaPairs([]);
      setLoading(false);
      return;
    }

    if (withLoading) {
      setLoading(true);
    }

    try {
      const data = await fetchQaKnowledgeDetailViewData(id);
      setKb(data.knowledge);
      setQaPairs(data.items);
    } catch (error) {
      console.error('获取问答知识库详情失败:', error);
      setKb(null);
      setQaPairs([]);
    } finally {
      if (withLoading) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    loadData(true);
  }, [id]);

  const filteredPairs = qaPairs.filter((pair) => {
    if (!searchKeyword) {
      return true;
    }

    const keyword = searchKeyword.toLowerCase();
    return (
      pair.question.toLowerCase().includes(keyword) ||
      pair.answer.toLowerCase().includes(keyword)
    );
  });

  // 处理单个选择
  const handleSelectItem = (pairId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(pairId)) {
        next.delete(pairId);
        setIsAllSelected(false);
      } else {
        next.add(pairId);
        // 检查是否全部选中
        if (next.size === filteredPairs.length) {
          setIsAllSelected(true);
        }
      }
      return next;
    });
  };

  // 处理全选/取消全选
  const handleSelectAll = () => {
    if (isAllSelected) {
      setSelectedIds(new Set());
      setIsAllSelected(false);
    } else {
      setSelectedIds(new Set(filteredPairs.map((pair) => pair.id)));
      setIsAllSelected(true);
    }
  };

  // 批量删除
  const handleBatchDelete = () => {
    if (selectedIds.size === 0) {
      show('请先选择要删除的问答', { type: 'error' });
      return;
    }
    setShowBatchDeleteModal(true);
  };

  // 确认批量删除
  const confirmBatchDelete = async () => {
    if (selectedIds.size === 0) {
      return;
    }

    try {
      // 并发删除所有选中的问答
      await Promise.all(
        Array.from(selectedIds).map((id) => deleteQaKnowledgeItem(id))
      );
      show(`成功删除 ${selectedIds.size} 条问答`, { type: 'success' });
      await loadData();
      setSelectedIds(new Set());
      setIsAllSelected(false);
    } catch (error) {
      console.error('批量删除问答失败:', error);
      show('批量删除失败，请重试', { type: 'error' });
    } finally {
      setShowBatchDeleteModal(false);
    }
  };

  const handleAdd = () => {
    setEditingPair(null);
    setModalQuestion('');
    setModalAnswer('');
    setShowModal(true);
  };

  const handleEdit = (pair: QaKnowledgePairItem) => {
    setEditingPair(pair);
    setModalQuestion(pair.question);
    setModalAnswer(pair.answer);
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!modalQuestion.trim() || !modalAnswer.trim()) {
      show('请填写完整的问题和答案', { type: 'error' });
      return;
    }

    if (!id) {
      return;
    }

    setSaving(true);

    try {
      if (editingPair) {
        await updateQaKnowledgeItem({
          id: editingPair.id,
          kbId: id,
          question: modalQuestion,
          answer: modalAnswer,
        });
        show('问答修改成功', { type: 'success' });
      } else {
        await createQaKnowledgeItem({
          kbId: id,
          question: modalQuestion,
          answer: modalAnswer,
        });
        show('问答添加成功', { type: 'success' });
      }

      await loadData();
      setShowModal(false);
    } catch (error) {
      console.error('保存问答失败:', error);
      show('保存失败，请重试', { type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (pairId: string) => {
    setDeletePairId(pairId);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!deletePairId) {
      return;
    }

    try {
      await deleteQaKnowledgeItem(deletePairId);
      await loadData();
      show('问答删除成功', { type: 'success' });
    } catch (error) {
      console.error('删除问答失败:', error);
      show('删除失败，请重试', { type: 'error' });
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
          <Link to={backToList} className="back-link">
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

  const canManageKnowledge = canManageResource(kb.userId);

  return (
    <div className="qa-detail-page">
      <div className="page-header">
        <div className="header-left">
          <Link to={backToList} className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">{kb.name}</h1>
            <p className="page-subtitle">共 {qaPairs.length} 条问答</p>
          </div>
        </div>
        {canManageKnowledge && (
          <div className="header-actions">
            <Link to={editPagePath} className="btn-secondary">
              <i className="fas fa-pen"></i> 编辑知识库
            </Link>
            <button className="btn-primary" onClick={handleAdd}>
              <i className="fas fa-plus"></i> 新增问答
            </button>
          </div>
        )}
      </div>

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
        <div className="toolbar-actions">
          {canManageKnowledge && filteredPairs.length > 0 && (
            <button
              className="batch-delete-btn"
              onClick={handleBatchDelete}
              disabled={selectedIds.size === 0}
              title={selectedIds.size > 0 ? `删除选中的 ${selectedIds.size} 条问答` : '请先选择要删除的问答'}
            >
              <i className="fas fa-trash"></i>
              批量删除
              {selectedIds.size > 0 && (
                <span className="selected-count">{selectedIds.size}</span>
              )}
            </button>
          )}
          <span className="result-count">
            {searchKeyword ? `找到 ${filteredPairs.length} 条结果` : `共 ${qaPairs.length} 条`}
          </span>
        </div>
      </div>

      <div className="qa-list">
        {filteredPairs.length === 0 ? (
          <EmptyState
            icon="comments"
            text={searchKeyword ? '未找到匹配的问答' : '暂无问答数据'}
            hint={searchKeyword ? '' : '点击上方"新增问答"按钮添加第一条问答'}
          />
        ) : (
          <>
            {canManageKnowledge && (
              <div className="qa-select-all-bar">
                <label className="select-all-checkbox">
                  <input
                    type="checkbox"
                    checked={isAllSelected && selectedIds.size === filteredPairs.length}
                    onChange={handleSelectAll}
                  />
                  <span>全选</span>
                  {selectedIds.size > 0 && !isAllSelected && (
                    <span className="selected-info">已选 {selectedIds.size} 项</span>
                  )}
                </label>
              </div>
            )}
            {filteredPairs.map((pair, index) => {
              const isSelected = selectedIds.has(pair.id);
              return (
                <div key={pair.id} className={`qa-item ${isSelected ? 'selected' : ''}`}>
                  {canManageKnowledge && (
                    <div className="qa-item-checkbox">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleSelectItem(pair.id)}
                      />
                    </div>
                  )}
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
                  {canManageKnowledge && (
                    <div className="qa-item-actions">
                      <button
                        className="action-btn edit-btn"
                        onClick={() => handleEdit(pair)}
                        title="编辑"
                      >
                        <i className="fas fa-edit"></i>
                      </button>
                      <button
                        className="action-btn delete-btn"
                        onClick={() => handleDelete(pair.id)}
                        title="删除"
                      >
                        <i className="fas fa-trash"></i>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}
      </div>

      {showModal && canManageKnowledge && (
        <div className="modal-backdrop" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">{editingPair ? '编辑问答' : '新增问答'}</h3>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">
                  问题 <span className="required">*</span>
                </label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="请输入问题"
                  value={modalQuestion}
                  onChange={(e) => setModalQuestion(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">
                  答案 <span className="required">*</span>
                </label>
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
              <button
                className="btn-cancel"
                onClick={() => setShowModal(false)}
                disabled={saving}
              >
                取消
              </button>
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

      {showDeleteModal && canManageKnowledge && (
        <div className="modal-backdrop" onClick={() => setShowDeleteModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title-row">
              <i className="fas fa-exclamation-triangle warning-icon"></i>
              <h3 className="modal-title">确认删除</h3>
            </div>
            <p className="modal-text">确定要删除该问答吗？此操作不可恢复。</p>
            <div className="modal-buttons">
              <button className="btn-cancel" onClick={() => setShowDeleteModal(false)}>
                取消
              </button>
              <button className="btn-danger" onClick={confirmDelete}>
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}

      {showBatchDeleteModal && canManageKnowledge && (
        <div className="modal-backdrop" onClick={() => setShowBatchDeleteModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title-row">
              <i className="fas fa-exclamation-triangle warning-icon"></i>
              <h3 className="modal-title">批量删除确认</h3>
            </div>
            <p className="modal-text">
              确定要删除选中的 <strong>{selectedIds.size}</strong> 条问答吗？此操作不可恢复。
            </p>
            <div className="modal-buttons">
              <button className="btn-cancel" onClick={() => setShowBatchDeleteModal(false)}>
                取消
              </button>
              <button className="btn-danger" onClick={confirmBatchDelete}>
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
