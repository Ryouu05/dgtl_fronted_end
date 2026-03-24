import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import UserAgreement from './pages/UserAgreement';
import PrivacyPolicy from './pages/PrivacyPolicy';
import MainLayout from './components/layout/MainLayout';
import Dashboard from './pages/Dashboard';
import AvatarList from './pages/Avatar';
import AvatarAdd from './pages/Avatar/Add';
import AvatarEdit from './pages/Avatar/Edit';
import FigureList from './pages/Figure';
import FigureAdd from './pages/Figure/Add';
import FigureEdit from './pages/Figure/Edit';
import VoiceList from './pages/Voice';
import VoiceAdd from './pages/Voice/Add';
import VoiceEdit from './pages/Voice/Edit';
import BackgroundList from './pages/Background';
import BackgroundAdd from './pages/Background/Add';
import BackgroundEdit from './pages/Background/Edit';
import KnowledgeList from './pages/Knowledge';
import DocKnowledge from './pages/Knowledge/Doc';
import QaKnowledge from './pages/Knowledge/Qa';
import KnowledgeAdd from './pages/Knowledge/Add';
import QaDetail from './pages/Knowledge/QaDetail';
import DocDetail from './pages/Knowledge/DocDetail';
import KnowledgeEdit from './pages/Knowledge/Edit';
import ContentManagement from './pages/Content';
import AiConfig from './pages/Content/AiConfig';
import AgreementManagement from './pages/Content/Agreement';
import AppInfo from './pages/Content/AppInfo';
import ScriptManagement from './pages/Content/Script';
import UserManagement from './pages/User';
import UserAdd from './pages/User/Add';
import UserEdit from './pages/User/Edit';
import Profile from './pages/Profile';
import { ThemeProvider } from './contexts/ThemeContext';
import './App.scss';

function App() {
  return (
    <ThemeProvider>
      <Routes className="w-full h-full">
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/user-agreement" element={<UserAgreement />} />
      <Route path="/privacy-policy" element={<PrivacyPolicy />} />
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/dashboard" element={
        <MainLayout>
          <Dashboard />
        </MainLayout>
      } />
      <Route path="/avatar" element={
        <MainLayout>
          <AvatarList />
        </MainLayout>
      } />
      <Route path="/avatar/add" element={
        <MainLayout>
          <AvatarAdd />
        </MainLayout>
      } />
      <Route path="/avatar/edit/:id" element={
        <MainLayout>
          <AvatarEdit />
        </MainLayout>
      } />
      <Route path="/figure" element={
        <MainLayout>
          <FigureList />
        </MainLayout>
      } />
      <Route path="/figure/add" element={
        <MainLayout>
          <FigureAdd />
        </MainLayout>
      } />
      <Route path="/figure/edit/:id" element={
        <MainLayout>
          <FigureEdit />
        </MainLayout>
      } />
      <Route path="/voice" element={
        <MainLayout>
          <VoiceList />
        </MainLayout>
      } />
      <Route path="/voice/add" element={
        <MainLayout>
          <VoiceAdd />
        </MainLayout>
      } />
      <Route path="/voice/edit/:id" element={
        <MainLayout>
          <VoiceEdit />
        </MainLayout>
      } />
      <Route path="/background" element={
        <MainLayout>
          <BackgroundList />
        </MainLayout>
      } />
      <Route path="/background/add" element={
        <MainLayout>
          <BackgroundAdd />
        </MainLayout>
      } />
      <Route path="/background/edit/:id" element={
        <MainLayout>
          <BackgroundEdit />
        </MainLayout>
      } />
      <Route path="/knowledge" element={
        <MainLayout>
          <KnowledgeList />
        </MainLayout>
      } />
      <Route path="/knowledge/doc" element={
        <MainLayout>
          <DocKnowledge />
        </MainLayout>
      } />
      <Route path="/knowledge/qa" element={
        <MainLayout>
          <QaKnowledge />
        </MainLayout>
      } />
      <Route path="/knowledge/add" element={
        <MainLayout>
          <KnowledgeAdd />
        </MainLayout>
      } />
      <Route path="/knowledge/qa/:id" element={
        <MainLayout>
          <QaDetail />
        </MainLayout>
      } />
      <Route path="/knowledge/doc/:id" element={
        <MainLayout>
          <DocDetail />
        </MainLayout>
      } />
      <Route path="/knowledge/edit/:id" element={
        <MainLayout>
          <KnowledgeEdit />
        </MainLayout>
      } />
      <Route path="/content" element={
        <MainLayout>
          <ContentManagement />
        </MainLayout>
      } />
      <Route path="/content/ai-config" element={
        <MainLayout>
          <AiConfig />
        </MainLayout>
      } />
      <Route path="/content/agreement" element={
        <MainLayout>
          <AgreementManagement />
        </MainLayout>
      } />
      <Route path="/content/app-info" element={
        <MainLayout>
          <AppInfo />
        </MainLayout>
      } />
      <Route path="/content/script" element={
        <MainLayout>
          <ScriptManagement />
        </MainLayout>
      } />
      <Route path="/user" element={
        <MainLayout>
          <UserManagement />
        </MainLayout>
      } />
      <Route path="/user/add" element={
        <MainLayout>
          <UserAdd />
        </MainLayout>
      } />
      <Route path="/user/edit/:id" element={
        <MainLayout>
          <UserEdit />
        </MainLayout>
      } />
      <Route path="/profile" element={
        <MainLayout>
          <Profile />
        </MainLayout>
      } />
    </Routes>
    </ThemeProvider>
  );
}

export default App;
