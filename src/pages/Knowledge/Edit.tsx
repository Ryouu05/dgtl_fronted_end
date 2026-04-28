import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useToast } from '@/hooks/useToast';
import {
  fetchDocKnowledgeDetail,
  fetchQaKnowledgeDetailViewData,
  updateDocKnowledge,
  updateQaKnowledge,
} from '@/services/knowledge.service';
import type {
  DocKnowledgeDetailItem,
  QaKnowledgeDetailItem,
} from '@/types/knowledge.types';
import { canManageResource } from '@/utils/resourcePermission';
import './Edit.scss';

export default function KnowledgeEdit() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { show } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [kbType, setKbType] = useState<'doc' | 'qa' | null>(null);
  const [kbDetail, setKbDetail] = useState<QaKnowledgeDetailItem | DocKnowledgeDetailItem | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  });

  const fromParam = searchParams.get('from') || 'system';
  const knowledgeTypeParam = searchParams.get('type');
  const backToList = kbType === 'doc' ? `/knowledge/doc?from=${fromParam}` : `/knowledge/qa?from=${fromParam}`;

  const loadKnowledgeDetail = async () => {
    if (!id) {
      show('知识库 ID 不存在', { type: 'error' });
      navigate('/knowledge');
      return;
    }

    setLoading(true);
    try {
      if (knowledgeTypeParam === 'qa') {
        const qaData = await fetchQaKnowledgeDetailViewData(id);
        setKbType('qa');
        setKbDetail(qaData.knowledge);
        setFormData({
          name: qaData.knowledge.name,
          description: qaData.knowledge.description,
        });
        return;
      }

      if (knowledgeTypeParam === 'doc') {
        const docData = await fetchDocKnowledgeDetail(id);
        setKbType('doc');
        setKbDetail(docData);
        setFormData({
          name: docData.name,
          description: docData.description,
        });
        return;
      }

      try {
        const qaData = await fetchQaKnowledgeDetailViewData(id);
        setKbType('qa');
        setKbDetail(qaData.knowledge);
        setFormData({
          name: qaData.knowledge.name,
          description: qaData.knowledge.description,
        });
      } catch {
        const docData = await fetchDocKnowledgeDetail(id);
        setKbType('doc');
        setKbDetail(docData);
        setFormData({
          name: docData.name,
          description: docData.description,
        });
      }
    } catch (error) {
      console.error('加载知识库详情失败', error);
      show('加载知识库失败', { type: 'error' });
      navigate('/knowledge');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadKnowledgeDetail();
  }, [id]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!id || !kbType) {
      return;
    }

    if (!formData.name.trim()) {
      show('请输入知识库名称', { type: 'error' });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
      };

      if (kbType === 'qa') {
        await updateQaKnowledge(id, payload);
      } else {
        await updateDocKnowledge(id, payload);
      }

      show('保存成功', { type: 'success' });
      navigate(backToList);
    } catch (error) {
      console.error('保存知识库失败', error);
      show('保存失败，请重试', { type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="kb-add-page">
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  if (!kbDetail || !kbType) {
    return (
      <div className="kb-add-page">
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

  const canManage = canManageResource(kbDetail.userId);

  return (
    <div className="kb-add-page">
      <div className="page-header">
        <div className="header-left">
          <Link to={backToList} className="back-link">
            <i className="fas fa-arrow-left"></i>
            <span>返回</span>
          </Link>
          <div className="header-title-group">
            <h1 className="page-title">
              {kbType === 'doc' ? '编辑文档知识库' : '编辑问答知识库'}
            </h1>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="kb-form">
        <div className="form-section">
          <div className="section-title">基本信息</div>
          <div className="form-group">
            <label className="form-label">
              知识库名称<span className="required">*</span>
            </label>
            <input
              type="text"
              className="form-input"
              placeholder="请输入知识库名称"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              maxLength={50}
              disabled={!canManage}
            />
          </div>
          <div className="form-group">
            <label className="form-label">描述</label>
            <textarea
              className="form-textarea"
              placeholder="请输入知识库描述"
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              disabled={!canManage}
            />
          </div>
        </div>

        {canManage && (
          <div className="form-actions">
            <button type="submit" className="btn-submit" disabled={saving}>
              {saving ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i>
                  保存中...
                </>
              ) : (
                <>
                  <i className="fas fa-save"></i>
                  保存修改
                </>
              )}
            </button>
            <Link to={backToList} className="btn-cancel">
              取消
            </Link>
          </div>
        )}
      </form>
    </div>
  );
}
