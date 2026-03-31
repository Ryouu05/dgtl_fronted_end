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

  if (total <= pageSize) return null;

  return (
    <div className="pagination">
      <div className="pagination-info">
        共 <span className="count-number">{total}</span> 条记录
      </div>
      <div className="pagination-controls">
        <button
          className="page-btn"
          onClick={() => onChange(current - 1)}
          disabled={current === 1}
        >
          <i className="fas fa-chevron-left"></i>
        </button>
        <span className="page-info">{current} / {totalPages || 1}</span>
        <button
          className="page-btn"
          onClick={() => onChange(current + 1)}
          disabled={current >= totalPages}
        >
          <i className="fas fa-chevron-right"></i>
        </button>
      </div>
    </div>
  );
}
