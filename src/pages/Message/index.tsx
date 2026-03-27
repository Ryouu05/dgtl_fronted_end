import { useState, useEffect } from 'react';
import { useMessages } from '@/hooks/useMessages';
import type { MessageType } from '@/types/message';
import MessageToolbar from '@/components/Message/MessageToolbar';
import MessageList from '@/components/Message/MessageList';
import './index.scss';

export default function MessageCenter() {
  const {
    messages,
    loading,
    error,
    activeTab,
    activeType,
    searchQuery,
    totalUnread,
    markAsRead,
    markAllAsRead,
    deleteMessage,
    setActiveTab,
    setActiveType,
    setSearchQuery,
  } = useMessages();

  const [selectedType, setSelectedType] = useState<MessageType | 'all'>('all');

  // 类型变更处理
  const handleTypeChange = (type: MessageType | 'all') => {
    setSelectedType(type);
    setActiveType(type);
  };

  // 搜索处理
  const handleSearch = (query: string) => {
    setSearchQuery(query);
  };

  // 标记所有已读
  const handleMarkAllRead = () => {
    markAllAsRead();
  };

  // 切换Tab
  const handleTabChange = (tab: 'all' | 'unread') => {
    setActiveTab(tab);
  };

  // 单个消息操作
  const handleMarkAsRead = (id: string) => {
    markAsRead(id);
  };

  const handleDeleteMessage = (id: string) => {
    if (window.confirm('确定要删除这条消息吗？')) {
      deleteMessage(id);
    }
  };

  if (loading) {
    return (
      <div className="message-center">
        <div className="loading-state">
          <i className="fas fa-spinner fa-spin"></i>
          <p>加载中...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="message-center">
        <div className="error-state">
          <i className="fas fa-exclamation-circle"></i>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="message-center">
      <div className="message-header">
        <div className="header-left">
          <h1 className="page-title">消息中心</h1>
          <span className="page-subtitle">
            {totalUnread > 0 ? `您有 ${totalUnread} 条未读消息` : '暂无未读消息'}
          </span>
        </div>
      </div>

      <MessageToolbar
        activeTab={activeTab}
        selectedType={selectedType}
        searchQuery={searchQuery}
        totalUnread={totalUnread}
        onTabChange={handleTabChange}
        onTypeChange={handleTypeChange}
        onSearch={handleSearch}
        onMarkAllRead={handleMarkAllRead}
      />

      <MessageList
        messages={messages}
        onMarkAsRead={handleMarkAsRead}
        onDelete={handleDeleteMessage}
      />
    </div>
  );
}
