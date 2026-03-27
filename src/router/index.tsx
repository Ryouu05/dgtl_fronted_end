import { createHashRouter, Navigate } from 'react-router-dom';

import App from '@/App';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import UserAgreement from '@/pages/UserAgreement';
import PrivacyPolicy from '@/pages/PrivacyPolicy';
import MainLayout from '../components/layout/MainLayout';
import Dashboard from '@/pages/Dashboard';
import Home from '@/pages/Home';
import AvatarList from '@/pages/Avatar';
import AvatarAdd from '@/pages/Avatar/Add';
import AvatarEdit from '@/pages/Avatar/Edit';
import FigureList from '@/pages/Figure';
import FigureAdd from '@/pages/Figure/Add';
import FigureEdit from '@/pages/Figure/Edit';
import VoiceList from '@/pages/Voice';
import VoiceAdd from '@/pages/Voice/Add';
import VoiceEdit from '@/pages/Voice/Edit';
import BackgroundList from '@/pages/Background';
import BackgroundAdd from '@/pages/Background/Add';
import BackgroundEdit from '@/pages/Background/Edit';
import KnowledgeList from '@/pages/Knowledge';
import DocKnowledge from '@/pages/Knowledge/Doc';
import QaKnowledge from '@/pages/Knowledge/Qa';
import KnowledgeAdd from '@/pages/Knowledge/Add';
import QaDetail from '@/pages/Knowledge/QaDetail';
import DocDetail from '@/pages/Knowledge/DocDetail';
import KnowledgeEdit from '@/pages/Knowledge/Edit';
import ContentManagement from '@/pages/Content';
import AiConfig from '@/pages/Content/AiConfig';
import AgreementManagement from '@/pages/Content/Agreement';
import AppInfo from '@/pages/Content/AppInfo';
import ScriptManagement from '@/pages/Content/Script';
import UserManagement from '@/pages/User';
import UserAdd from '@/pages/User/Add';
import UserEdit from '@/pages/User/Edit';
import Profile from '@/pages/Profile';
import MessageCenter from '@/pages/Message';

const router = createHashRouter([
  {
    path: '/',
    element: <App />,
    children: [
      {
        index: true,
        element: <Navigate to="/home" replace />
      },
      {
        path: 'home',
        element: (
          <MainLayout>
            <Home />
          </MainLayout>
        )
      },
      {
        path: 'login',
        element: <Login />
      },
      {
        path: 'register',
        element: <Register />
      },
      {
        path: 'user-agreement',
        element: <UserAgreement />
      },
      {
        path: 'privacy-policy',
        element: <PrivacyPolicy />
      },
      {
        path: 'dashboard',
        element: (
          <MainLayout>
            <Dashboard />
          </MainLayout>
        )
      },
      {
        path: 'avatar',
        element: (
          <MainLayout>
            <AvatarList />
          </MainLayout>
        )
      },
      {
        path: 'avatar/add',
        element: (
          <MainLayout>
            <AvatarAdd />
          </MainLayout>
        )
      },
      {
        path: 'avatar/edit/:id',
        element: (
          <MainLayout>
            <AvatarEdit />
          </MainLayout>
        )
      },
      {
        path: 'figure',
        element: (
          <MainLayout>
            <FigureList />
          </MainLayout>
        )
      },
      {
        path: 'figure/add',
        element: (
          <MainLayout>
            <FigureAdd />
          </MainLayout>
        )
      },
      {
        path: 'figure/edit/:id',
        element: (
          <MainLayout>
            <FigureEdit />
          </MainLayout>
        )
      },
      {
        path: 'voice',
        element: (
          <MainLayout>
            <VoiceList />
          </MainLayout>
        )
      },
      {
        path: 'voice/add',
        element: (
          <MainLayout>
            <VoiceAdd />
          </MainLayout>
        )
      },
      {
        path: 'voice/edit/:id',
        element: (
          <MainLayout>
            <VoiceEdit />
          </MainLayout>
        )
      },
      {
        path: 'background',
        element: (
          <MainLayout>
            <BackgroundList />
          </MainLayout>
        )
      },
      {
        path: 'background/add',
        element: (
          <MainLayout>
            <BackgroundAdd />
          </MainLayout>
        )
      },
      {
        path: 'background/edit/:id',
        element: (
          <MainLayout>
            <BackgroundEdit />
          </MainLayout>
        )
      },
      {
        path: 'knowledge',
        element: (
          <MainLayout>
            <KnowledgeList />
          </MainLayout>
        )
      },
      {
        path: 'knowledge/doc',
        element: (
          <MainLayout>
            <DocKnowledge />
          </MainLayout>
        )
      },
      {
        path: 'knowledge/qa',
        element: (
          <MainLayout>
            <QaKnowledge />
          </MainLayout>
        )
      },
      {
        path: 'knowledge/add',
        element: (
          <MainLayout>
            <KnowledgeAdd />
          </MainLayout>
        )
      },
      {
        path: 'knowledge/qa/:id',
        element: (
          <MainLayout>
            <QaDetail />
          </MainLayout>
        )
      },
      {
        path: 'knowledge/doc/:id',
        element: (
          <MainLayout>
            <DocDetail />
          </MainLayout>
        )
      },
      {
        path: 'knowledge/edit/:id',
        element: (
          <MainLayout>
            <KnowledgeEdit />
          </MainLayout>
        )
      },
      {
        path: 'content',
        element: (
          <MainLayout>
            <ContentManagement />
          </MainLayout>
        )
      },
      {
        path: 'content/ai-config',
        element: (
          <MainLayout>
            <AiConfig />
          </MainLayout>
        )
      },
      {
        path: 'content/agreement',
        element: (
          <MainLayout>
            <AgreementManagement />
          </MainLayout>
        )
      },
      {
        path: 'content/app-info',
        element: (
          <MainLayout>
            <AppInfo />
          </MainLayout>
        )
      },
      {
        path: 'content/script',
        element: (
          <MainLayout>
            <ScriptManagement />
          </MainLayout>
        )
      },
      {
        path: 'user',
        element: (
          <MainLayout>
            <UserManagement />
          </MainLayout>
        )
      },
      {
        path: 'user/add',
        element: (
          <MainLayout>
            <UserAdd />
          </MainLayout>
        )
      },
      {
        path: 'user/edit/:id',
        element: (
          <MainLayout>
            <UserEdit />
          </MainLayout>
        )
      },
      {
        path: 'profile',
        element: (
          <MainLayout>
            <Profile />
          </MainLayout>
        )
      },
      {
        path: 'message',
        element: (
          <MainLayout>
            <MessageCenter />
          </MainLayout>
        )
      }
    ]
  }
]);

export default router;
