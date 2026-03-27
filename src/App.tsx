import { Outlet } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import { MessageProvider } from './contexts/MessageContext';
import './App.scss';

function App() {
  return (
    <ThemeProvider>
      <MessageProvider>
        <Outlet />
      </MessageProvider>
    </ThemeProvider>
  );
}

export default App;
