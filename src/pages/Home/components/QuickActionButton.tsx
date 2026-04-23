import React from 'react';
import { Link } from 'react-router-dom';
import type { QuickActionButtonProps } from '@/types/home.types';
import './QuickActionButton.scss';

const QuickActionButton: React.FC<QuickActionButtonProps> = ({ icon, label, to }) => {
  return (
    <Link to={to} className="quick-action-button">
      <span className="quick-action-icon" aria-hidden="true">
        <i className={icon}></i>
      </span>
      <span className="quick-action-label">{label}</span>
    </Link>
  );
};

export default QuickActionButton;
