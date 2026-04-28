import { Suspense, lazy, type ReactNode } from 'react';
import { createHashRouter, Navigate, Outlet } from 'react-router-dom';

import App from '@/App';
import AuthGuard from '@/components/AuthGuard';
import MainLayout from '@/components/layout/MainLayout';
import { isAdmin } from '@/utils/auth';

const Login = lazy(() => import('@/pages/Login'));
const Register = lazy(() => import('@/pages/Register'));
const UserAgreement = lazy(() => import('@/pages/UserAgreement'));
const PrivacyPolicy = lazy(() => import('@/pages/PrivacyPolicy'));
const Dashboard = lazy(() => import('@/pages/Dashboard'));
const Home = lazy(() => import('@/pages/Home'));
const DigitalHumanList = lazy(() => import('@/pages/DigitalHuman'));
const DigitalHumanAdd = lazy(() => import('@/pages/DigitalHuman/Add'));
const ImagePersonaList = lazy(() => import('@/pages/ImagePersona'));
const ImagePersonaAdd = lazy(() => import('@/pages/ImagePersona/Add'));
const ImagePersonaEdit = lazy(() => import('@/pages/ImagePersona/Edit'));
const VoiceList = lazy(() => import('@/pages/Voice'));
const VoiceAdd = lazy(() => import('@/pages/Voice/Add'));
const BackgroundList = lazy(() => import('@/pages/Background'));
const BackgroundAdd = lazy(() => import('@/pages/Background/Add'));
const KnowledgeList = lazy(() => import('@/pages/Knowledge'));
const DocKnowledge = lazy(() => import('@/pages/Knowledge/Doc'));
const QaKnowledge = lazy(() => import('@/pages/Knowledge/Qa'));
const KnowledgeAdd = lazy(() => import('@/pages/Knowledge/Add'));
const QaDetail = lazy(() => import('@/pages/Knowledge/QaDetail'));
const DocDetail = lazy(() => import('@/pages/Knowledge/DocDetail'));
const KnowledgeEdit = lazy(() => import('@/pages/Knowledge/Edit'));
const ContentManagement = lazy(() => import('@/pages/Content'));
const AiConfig = lazy(() => import('@/pages/Content/AiConfig'));
const AgreementManagement = lazy(() => import('@/pages/Content/Agreement'));
const AppInfo = lazy(() => import('@/pages/Content/AppInfo'));
const ScriptManagement = lazy(() => import('@/pages/Content/Script'));
const OperationLog = lazy(() => import('@/pages/Content/OperationLog'));
const UserQuota = lazy(() => import('@/pages/Content/UserQuota'));
const UserManagement = lazy(() => import('@/pages/User'));
const UserAdd = lazy(() => import('@/pages/User/Add'));
const UserEdit = lazy(() => import('@/pages/User/Edit'));
const Profile = lazy(() => import('@/pages/Profile'));
const MessageCenter = lazy(() => import('@/pages/Message'));
const ResourceLibraryList = lazy(() => import('@/pages/ResourceLibrary'));
const ResourceLibraryAdd = lazy(() => import('@/pages/ResourceLibrary/Add'));
const VideoLibraryList = lazy(() => import('@/pages/VideoLibrary'));
const VideoLibraryEdit = lazy(() => import('@/pages/VideoLibrary/Edit'));
const VideoLibraryManage = lazy(() => import('@/pages/VideoLibrary/Manage'));
const DocLibraryList = lazy(() => import('@/pages/DocLibrary'));
const DocLibraryEdit = lazy(() => import('@/pages/DocLibrary/Edit'));
const DocLibraryManage = lazy(() => import('@/pages/DocLibrary/Manage'));

const RouteLoading = () => <div style={{ padding: '32px', textAlign: 'center' }}>加载中...</div>;

const renderStandalone = (page: ReactNode) => (
  <Suspense fallback={<RouteLoading />}>
    {page}
  </Suspense>
);

const renderWithLayout = (page: ReactNode) => (
  <MainLayout>
    <Suspense fallback={<RouteLoading />}>
      {page}
    </Suspense>
  </MainLayout>
);

const buildResourceLibraryRoutes = (prefix = '') => {
  const basePath = prefix ? `${prefix}/resource-library` : 'resource-library';

  return [
    {
      path: `${basePath}/video`,
      element: renderWithLayout(<VideoLibraryList />),
    },
    {
      path: `${basePath}/video/add`,
      element: renderWithLayout(<VideoLibraryEdit />),
    },
    {
      path: `${basePath}/video/edit/:id`,
      element: renderWithLayout(<VideoLibraryEdit />),
    },
    {
      path: `${basePath}/video/manage/:id`,
      element: renderWithLayout(<VideoLibraryManage />),
    },
    {
      path: `${basePath}/doc`,
      element: renderWithLayout(<DocLibraryList />),
    },
    {
      path: `${basePath}/doc/add`,
      element: renderWithLayout(<DocLibraryEdit />),
    },
    {
      path: `${basePath}/doc/edit/:id`,
      element: renderWithLayout(<DocLibraryEdit />),
    },
    {
      path: `${basePath}/doc/manage/:id`,
      element: renderWithLayout(<DocLibraryManage />),
    },
  ];
};

const router = createHashRouter([
  {
    path: '/',
    element: <App />,
    children: [
      {
        path: 'login',
        element: renderStandalone(<Login />),
      },
      {
        path: 'register',
        element: renderStandalone(<Register />),
      },
      {
        path: 'user-agreement',
        element: renderStandalone(<UserAgreement />),
      },
      {
        path: 'privacy-policy',
        element: renderStandalone(<PrivacyPolicy />),
      },
      {
        element: (
          <AuthGuard>
            <Outlet />
          </AuthGuard>
        ),
        children: [
          {
            index: true,
            element: <Navigate to={isAdmin() ? '/dashboard' : '/home'} replace />,
          },
          {
            path: 'home',
            element: renderWithLayout(<Home />),
          },
          {
            path: 'dashboard',
            element: renderWithLayout(<Dashboard />),
          },
          {
            path: 'avatar',
            element: renderWithLayout(<ImagePersonaList />),
          },
          {
            path: 'avatar/add',
            element: renderWithLayout(<ImagePersonaAdd />),
          },
          {
            path: 'avatar/edit/:id',
            element: renderWithLayout(<ImagePersonaEdit />),
          },
          {
            path: 'figure',
            element: renderWithLayout(<DigitalHumanList />),
          },
          {
            path: 'figure/add',
            element: renderWithLayout(<DigitalHumanAdd />),
          },
          {
            path: 'figure/edit/:id',
            element: renderWithLayout(<DigitalHumanAdd />),
          },
          {
            path: 'voice',
            element: renderWithLayout(<VoiceList />),
          },
          {
            path: 'voice/add',
            element: renderWithLayout(<VoiceAdd />),
          },
          {
            path: 'voice/add/:id',
            element: renderWithLayout(<VoiceAdd />),
          },
          {
            path: 'background',
            element: renderWithLayout(<BackgroundList />),
          },
          {
            path: 'background/add',
            element: renderWithLayout(<BackgroundAdd />),
          },
          {
            path: 'background/add/:id',
            element: renderWithLayout(<BackgroundAdd />),
          },
          {
            path: 'knowledge',
            element: renderWithLayout(<KnowledgeList />),
          },
          {
            path: 'knowledge/doc',
            element: renderWithLayout(<DocKnowledge />),
          },
          {
            path: 'knowledge/qa',
            element: renderWithLayout(<QaKnowledge />),
          },
          {
            path: 'knowledge/add',
            element: renderWithLayout(<KnowledgeAdd />),
          },
          {
            path: 'knowledge/qa/:id',
            element: renderWithLayout(<QaDetail />),
          },
          {
            path: 'knowledge/doc/:id',
            element: renderWithLayout(<DocDetail />),
          },
          {
            path: 'knowledge/edit/:id',
            element: renderWithLayout(<KnowledgeEdit />),
          },
          {
            path: 'content',
            element: renderWithLayout(<ContentManagement />),
          },
          {
            path: 'content/ai-config',
            element: renderWithLayout(<AiConfig />),
          },
          {
            path: 'content/agreement',
            element: renderWithLayout(<AgreementManagement />),
          },
          {
            path: 'content/app-info',
            element: renderWithLayout(<AppInfo />),
          },
          {
            path: 'content/script',
            element: renderWithLayout(<ScriptManagement />),
          },
          {
            path: 'content/operation-log',
            element: renderWithLayout(<OperationLog />),
          },
          {
            path: 'content/user-quota',
            element: renderWithLayout(<UserQuota />),
          },
          {
            path: 'user',
            element: renderWithLayout(<UserManagement />),
          },
          {
            path: 'user/add',
            element: renderWithLayout(<UserAdd />),
          },
          {
            path: 'user/edit/:id',
            element: renderWithLayout(<UserEdit />),
          },
          {
            path: 'profile',
            element: renderWithLayout(<Profile />),
          },
          {
            path: 'message',
            element: renderWithLayout(<MessageCenter />),
          },
          {
            path: 'resource-library',
            element: renderWithLayout(<ResourceLibraryList />),
          },
          {
            path: 'resource-library/add',
            element: renderWithLayout(<ResourceLibraryAdd />),
          },
          ...buildResourceLibraryRoutes(),
          ...buildResourceLibraryRoutes('user'),
        ],
      },
    ],
  },
]);

export default router;
