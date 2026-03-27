/**
 * 额度限制提示弹窗组件
 * 当用户达到使用限制时显示友好提示
 */

import React from 'react';
import './QuotaLimitModal.scss';

export interface QuotaLimitModalProps {
  /** 是否显示弹窗 */
  open: boolean;
  /** 限制类型 */
  type: 'figure' | 'voice' | 'storage' | 'role';
  /** 关闭弹窗回调 */
  onClose: () => void;
}

const QuotaLimitModal: React.FC<QuotaLimitModalProps> = ({ open, type, onClose }) => {
  if (!open) return null;

  const getLimitInfo = () => {
    switch (type) {
      case 'figure':
        return {
          icon: '🎭',
          title: '形象生成次数已用完',
          message: '您已达到形象生成次数限制，无法继续创建新的数字人形象。',
          tips: [
            '升级套餐可获得更多形象生成次数',
            '删除不需要的形象可释放空间',
            '联系管理员申请额外额度'
          ]
        };
      case 'voice':
        return {
          icon: '🎙️',
          title: '声音克隆次数已用完',
          message: '您已达到声音克隆次数限制，无法继续克隆新声音。',
          tips: [
            '升级套餐可获得更多声音克隆次数',
            '删除不需要的声音可释放空间',
            '联系管理员申请额外额度'
          ]
        };
      case 'storage':
        return {
          icon: '💾',
          title: '存储空间不足',
          message: '您的存储空间已用完，无法继续上传文件。',
          tips: [
            '清理不需要的文件释放空间',
            '升级套餐可获得更大存储空间',
            '联系管理员申请额外额度'
          ]
        };
      case 'role':
        return {
          icon: '👤',
          title: '角色数量已达上限',
          message: '您已达到数字人角色数量限制，无法继续创建新角色。',
          tips: [
            '升级套餐可创建更多角色',
            '删除不需要的角色可释放名额',
            '联系管理员申请额外额度'
          ]
        };
    }
  };

  const limitInfo = getLimitInfo();

  return (
    <div className="quota-limit-backdrop" onClick={onClose}>
      <div className="quota-limit-modal" onClick={(e) => e.stopPropagation()}>
        <div className="quota-limit-header">
          <div className="quota-limit-icon">{limitInfo.icon}</div>
          <h3 className="quota-limit-title">{limitInfo.title}</h3>
          <button onClick={onClose} className="quota-limit-close">
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="quota-limit-body">
          <p className="quota-limit-message">{limitInfo.message}</p>

          <div className="quota-limit-tips">
            <div className="tips-title">
              <i className="fas fa-lightbulb"></i>
              <span>建议操作</span>
            </div>
            <ul className="tips-list">
              {limitInfo.tips.map((tip, index) => (
                <li key={index}>
                  <i className="fas fa-check-circle"></i>
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="quota-limit-footer">
          <button onClick={onClose} className="btn-secondary">
            我知道了
          </button>
          <button className="btn-primary">
            <i className="fas fa-crown"></i>
            升级套餐
          </button>
        </div>
      </div>
    </div>
  );
};

export default QuotaLimitModal;
