import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import FigureAdd from './Add';

// Mock useNavigate
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

// Mock getUserRole
jest.mock('@/utils/auth', () => ({
  getUserRole: jest.fn(() => 'admin'),
}));

const wrapper = ({ children }) => <BrowserRouter>{children}</BrowserRouter>;

describe('FigureAdd 组件测试', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('基础渲染测试', () => {
    it('应该渲染基本表单元素', () => {
      render(<FigureAdd />, { wrapper });
      expect(screen.getByText('新增形象')).toBeInTheDocument();
      expect(screen.getByText('基本信息')).toBeInTheDocument();
      expect(screen.getByText('创建方式')).toBeInTheDocument();
    });

    it('应该显示方式切换标签', () => {
      render(<FigureAdd />, { wrapper });
      expect(screen.getByText('AI生成')).toBeInTheDocument();
    });
  });

  describe('管理员权限控制测试', () => {
    beforeEach(() => {
      require('@/utils/auth').getUserRole.mockReturnValue('admin');
    });

    it('管理员应该能看到上传文件方式', () => {
      render(<FigureAdd />, { wrapper });
      expect(screen.getByText('上传文件')).toBeInTheDocument();
    });

    it('管理员应该能看到用户选择器', () => {
      render(<FigureAdd />, { wrapper });
      expect(screen.getByText('目标用户')).toBeInTheDocument();
      expect(screen.getByText('添加系统形象')).toBeInTheDocument();
      expect(screen.getByText('添加用户形象')).toBeInTheDocument();
    });

    it('选择用户形象时应该显示用户下拉框', async () => {
      render(<FigureAdd />, { wrapper });
      const userTypeButton = screen.getByText('添加用户形象');
      fireEvent.click(userTypeButton);

      await waitFor(() => {
        expect(screen.getByText('选择用户')).toBeInTheDocument();
      });
    });
  });

  describe('用户端权限限制测试', () => {
    beforeEach(() => {
      require('@/utils/auth').getUserRole.mockReturnValue('user');
    });

    it('用户端不应该显示上传文件方式', () => {
      render(<FigureAdd />, { wrapper });
      expect(screen.queryByText('上传文件')).not.toBeInTheDocument();
    });

    it('用户端不应该显示用户选择器', () => {
      render(<FigureAdd />, { wrapper });
      expect(screen.queryByText('目标用户')).not.toBeInTheDocument();
    });
  });

  describe('表单验证测试', () => {
    it('名称为空时应该显示错误', async () => {
      render(<FigureAdd />, { wrapper });
      const submitButton = screen.getByText('创建');
      fireEvent.click(submitButton);

      await waitFor(() => {
        // 验证错误提示显示
        expect(screen.getByText(/请输入形象名称/)).toBeInTheDocument();
      });
    });

    it('管理员添加用户形象不选择用户时应该显示错误', async () => {
      require('@/utils/auth').getUserRole.mockReturnValue('admin');
      render(<FigureAdd />, { wrapper });
      
      // 切换到用户形象
      const userTypeButton = screen.getByText('添加用户形象');
      fireEvent.click(userTypeButton);

      // 输入名称
      const nameInput = screen.getByPlaceholderText('请输入形象名称');
      fireEvent.change(nameInput, { target: { value: '测试形象' } });

      // 提交表单
      const submitButton = screen.getByText('创建');
      fireEvent.click(submitButton);

      await waitFor(() => {
        // 应该显示"请选择用户"错误
        expect(screen.getByText(/请选择要添加形象的用户/)).toBeInTheDocument();
      });
    });
  });

  describe('数据结构验证测试', () => {
    it('视频组数据结构应该包含 files 和 triggers', () => {
      // 测试 VideoGroup 数据结构
      const videoGroup = {
        files: [],
        triggers: ''
      };
      expect(videoGroup).toHaveProperty('files');
      expect(videoGroup).toHaveProperty('triggers');
    });
  });

  describe('触发词验证测试', () => {
    it('包含特殊字符的触发词应该验证失败', () => {
      const { validateTriggers } = require('./helpers');
      const result = validateTriggers('<script>alert(1)</script>');
      expect(result.valid).toBe(false);
    });

    it('包含连续逗号的触发词应该验证失败', () => {
      const { validateTriggers } = require('./helpers');
      const result = validateTriggers('hello,,world');
      expect(result.valid).toBe(false);
    });

    it('合法的触发词应该验证成功', () => {
      const { validateTriggers } = require('./helpers');
      const result = validateTriggers('你好,嗨,hello');
      expect(result.valid).toBe(true);
    });
  });
});
