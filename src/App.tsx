import { MotionConfig } from 'framer-motion';
import { DesktopShell } from './components/shell/DesktopShell';
import { AuthProvider } from './context/AuthContext';
import { PortfolioDataProvider } from './context/PortfolioDataContext';
import { SessionProvider } from './context/SessionContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { WindowManagerProvider } from './context/WindowManagerContext';

function DesktopRoot() {
  const { animationsEnabled } = useTheme();

  return (
    <MotionConfig reducedMotion={animationsEnabled ? 'user' : 'always'}>
      <DesktopShell />
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <PortfolioDataProvider>
        <AuthProvider>
          <SessionProvider>
            <WindowManagerProvider>
              <DesktopRoot />
            </WindowManagerProvider>
          </SessionProvider>
        </AuthProvider>
      </PortfolioDataProvider>
    </ThemeProvider>
  );
}
