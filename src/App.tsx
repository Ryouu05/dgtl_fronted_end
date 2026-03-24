import { Outlet } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import './App.scss';

function App() {
  return (
    <ThemeProvider>
      <Outlet />
    </ThemeProvider>
  );
}

export default App;
