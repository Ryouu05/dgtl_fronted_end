import { useState } from 'react';

interface PaginationProps {
  /** 当前页码 */
  current: number;
  /** 数据总条数 */
  total: number;
  /** 每页条数 */
  pageSize: number;
  /** 页码变更回调 */
  onChange: (page: number) => void;
}

export default function Pagination({ current, total, pageSize, onChange }: PaginationProps) {
  const totalPages = Math.ceil(total / pageSize);
  const [inputValue, setInputValue] = useState('');

  const hasMultiplePages = totalPages > 1;

  const handleJumpToPage = () => {
    const page = parseInt(inputValue);
    if (!isNaN(page) && page >= 1 && page <= totalPages) {
      onChange(page);
      setInputValue('');
    } else {
      alert(`请输入 1 到 ${totalPages} 之间的页码`);
      setInputValue('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.currentTarget.blur(); // 先失焦，触发 onBlur
    }
  };

  return (
    <div className="pagination">
      <div className="pagination-info">
        共 <span className="count-number">{total}</span> 条记录
      </div>
      {hasMultiplePages && (
        <div className="pagination-controls">
          <button
            className="page-btn"
            onClick={() => onChange(1)}
            disabled={current === 1}
            title="首页"
          >
            <i className="fas fa-angle-double-left"></i>
          </button>
          <button
            className="page-btn"
            onClick={() => onChange(current - 1)}
            disabled={current === 1}
            title="上一页"
          >
            <i className="fas fa-chevron-left"></i>
          </button>

          <span className="page-info">{current} / {totalPages || 1}</span>

          <button
            className="page-btn"
            onClick={() => onChange(current + 1)}
            disabled={current >= totalPages}
            title="下一页"
          >
            <i className="fas fa-chevron-right"></i>
          </button>
          <button
            className="page-btn"
            onClick={() => onChange(totalPages)}
            disabled={current >= totalPages}
            title="末页"
          >
            <i className="fas fa-angle-double-right"></i>
          </button>

          <div className="page-jump-section">
            <span className="page-jump-label">跳至</span>
            <input
              type="number"
              className="page-input"
              min={1}
              max={totalPages}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              onBlur={handleJumpToPage}
              placeholder="页码"
            />
            <span className="page-jump-label">页</span>
            <button
              className="page-jump-btn"
              onClick={handleJumpToPage}
            >
              确定
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
