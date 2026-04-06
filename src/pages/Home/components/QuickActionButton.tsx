/**
 * QuickActionButton - 快捷操作按钮组件
 *
 * @description 快捷操作按钮，支持路由跳转
 * @author 浮浮酱
 * @date 2026-03-25
 */

import React from 'react';
import { Link } from 'react-router-dom';
import type { QuickActionButtonProps } from '@/types/home.types';
import './QuickActionButton.scss';

/**
 * QuickActionButton 组件
 *
 * @param props - QuickActionButtonProps
 * @returns JSX.Element
 */
const QuickActionButton: React.FC<QuickActionButtonProps> = ({ icon, label, to }) => {
  return (
    <Link to={to} className="quick-action-button">
      {/* 图标 */}
      <span className="quick-action-icon">{icon}</span>

      {/* 文字标签 */}
      <span className="quick-action-label">{label}</span>
    </Link>
  );
};

export default QuickActionButton;
