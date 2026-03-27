import React, { createContext, useContext, useReducer, useCallback, ReactNode } from 'react';
import type { MessageItem, MessageFilters } from '@/types/message';

// ============================================================================
// 1. State Interface
// ============================================================================
interface MessageState {
  messages: MessageItem[];
  initializedRole: string | null;
  filters: MessageFilters;
  selectedIds: Set<string>;
}

// ============================================================================
// 2. Action Types
// ============================================================================
type MessageAction =
  | { type: 'INIT_MESSAGES'; payload: { messages: MessageItem[]; role: string } }
  | { type: 'UPDATE_FILTERS'; payload: Partial<MessageFilters> }
  | { type: 'TOGGLE_SELECTION'; payload: string }
  | { type: 'CLEAR_SELECTION' }
  | { type: 'MARK_AS_READ'; payload: string }
  | { type: 'MARK_ALL_AS_READ' }
  | { type: 'DELETE_MESSAGES'; payload: string[] };

// ============================================================================
// 3. Initial State & Helper
// ============================================================================
const createInitialState = (): MessageState => ({
  messages: [],
  initializedRole: null,
  filters: {
    keyword: '',
    category: 'all',
    isRead: 'all',
    priority: 'all',
    startDate: null,
    endDate: null,
    sortField: 'createTime',
    sortOrder: 'desc',
  },
  selectedIds: new Set<string>(),
});

// ============================================================================
// 4. Reducer
// ============================================================================
const messageReducer = (state: MessageState, action: MessageAction): MessageState => {
  switch (action.type) {
    case 'INIT_MESSAGES': {
      const { messages, role } = action.payload;
      // 限制最多保留100条消息
      const limitedMessages = messages.slice(0, 100);
      return {
        ...state,
        messages: limitedMessages,
        initializedRole: role,
        selectedIds: new Set<string>(),
      };
    }

    case 'UPDATE_FILTERS': {
      return {
        ...state,
        filters: { ...state.filters, ...action.payload },
        selectedIds: new Set<string>(),
      };
    }

    case 'TOGGLE_SELECTION': {
      const newSelectedIds = new Set(state.selectedIds);
      if (newSelectedIds.has(action.payload)) {
        newSelectedIds.delete(action.payload);
      } else {
        newSelectedIds.add(action.payload);
      }
      return { ...state, selectedIds: newSelectedIds };
    }

    case 'CLEAR_SELECTION': {
      return { ...state, selectedIds: new Set<string>() };
    }

    case 'MARK_AS_READ': {
      const id = action.payload;
      const updatedMessages = state.messages.map(msg =>
        msg.id === id ? { ...msg, isRead: true, readTime: new Date().toISOString() } : msg
      );
      return { ...state, messages: updatedMessages };
    }

    case 'MARK_ALL_AS_READ': {
      const now = new Date().toISOString();
      const updatedMessages = state.messages.map(msg =>
        !msg.isRead ? { ...msg, isRead: true, readTime: now } : msg
      );
      return { ...state, messages: updatedMessages };
    }

    case 'DELETE_MESSAGES': {
      const idsToDelete = new Set(action.payload);
      const filteredMessages = state.messages.filter(msg => !idsToDelete.has(msg.id));
      const newSelectedIds = new Set(
        Array.from(state.selectedIds).filter(id => !idsToDelete.has(id))
      );
      return {
        ...state,
        messages: filteredMessages,
        selectedIds: newSelectedIds,
      };
    }

    default:
      return state;
  }
};

// ============================================================================
// 5. Context Interface
// ============================================================================
interface MessageContextValue {
  state: MessageState;
  dispatch: React.Dispatch<MessageAction>;
  initMessages: (messages: MessageItem[], role: string) => void;
  updateFilters: (filters: Partial<MessageFilters>) => void;
  toggleSelection: (id: string) => void;
  clearSelection: () => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  deleteMessages: (ids: string[]) => void;
}

const MessageContext = createContext<MessageContextValue | undefined>(undefined);

// ============================================================================
// 6. Provider Component
// ============================================================================
interface MessageProviderProps {
  children: ReactNode;
}

export const MessageProvider: React.FC<MessageProviderProps> = ({ children }) => {
  const [state, dispatch] = useReducer(messageReducer, createInitialState());

  // Wrapper functions for better type safety and developer experience
  const initMessages = useCallback((messages: MessageItem[], role: string) => {
    dispatch({ type: 'INIT_MESSAGES', payload: { messages, role } });
  }, []);

  const updateFilters = useCallback((filters: Partial<MessageFilters>) => {
    dispatch({ type: 'UPDATE_FILTERS', payload: filters });
  }, []);

  const toggleSelection = useCallback((id: string) => {
    dispatch({ type: 'TOGGLE_SELECTION', payload: id });
  }, []);

  const clearSelection = useCallback(() => {
    dispatch({ type: 'CLEAR_SELECTION' });
  }, []);

  const markAsRead = useCallback((id: string) => {
    dispatch({ type: 'MARK_AS_READ', payload: id });
  }, []);

  const markAllAsRead = useCallback(() => {
    dispatch({ type: 'MARK_ALL_AS_READ' });
  }, []);

  const deleteMessages = useCallback((ids: string[]) => {
    dispatch({ type: 'DELETE_MESSAGES', payload: ids });
  }, []);

  const value: MessageContextValue = {
    state,
    dispatch,
    initMessages,
    updateFilters,
    toggleSelection,
    clearSelection,
    markAsRead,
    markAllAsRead,
    deleteMessages,
  };

  return <MessageContext.Provider value={value}>{children}</MessageContext.Provider>;
};

// ============================================================================
// 7. Custom Hook
// ============================================================================
export const useMessageContext = (): MessageContextValue => {
  const context = useContext(MessageContext);
  if (context === undefined) {
    throw new Error('useMessageContext must be used within a MessageProvider');
  }
  return context;
};
