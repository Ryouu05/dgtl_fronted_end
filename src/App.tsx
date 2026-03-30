import { Outlet } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { MessageProvider } from './contexts/MessageContext';
import { ToastProvider } from './contexts/ToastContext';
import './App.scss';

function App() {
  return (
    <ThemeProvider>
      <MessageProvider>
        <ToastProvider>
          <Outlet />
        </ToastProvider>
      </MessageProvider>
    </ThemeProvider>
  );
}

export default App;
