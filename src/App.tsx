import { useState } from 'react';
import { PorscheDesignSystemProvider } from '@porsche-design-system/components-react';
import { useAuth } from './lib/auth';
import { useTheme } from './lib/theme';
import { PSpinner, PIcon } from '@porsche-design-system/components-react';
import type { Workspace } from './types';
import AuthScreen from './components/AuthScreen';
import WorkspaceList from './components/WorkspaceList';
import MapCanvas from './components/MapCanvas';

export default function App() {
  const { session, loading, signOut } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace | null>(null);

  return (
    <PorscheDesignSystemProvider theme={theme}>
      {loading ? (
        <div className="min-h-screen bg-canvas flex items-center justify-center">
          <PSpinner size="large" />
        </div>
      ) : !session ? (
        <AuthScreen />
      ) : activeWorkspace ? (
        <MapCanvas
          workspace={activeWorkspace}
          onBack={() => setActiveWorkspace(null)}
        />
      ) : (
        <div className="relative">
          <div className="fixed top-4 right-4 z-50 flex gap-2">
            <button
              className="p-2 rounded-lg bg-surface border border-contrast-low hover:opacity-80 transition-opacity"
              onClick={toggleTheme}
              title="Tema değiştir"
            >
              <PIcon name={theme === 'light' ? 'moon' : 'light'} />
            </button>
            <button
              className="p-2 rounded-lg bg-surface border border-contrast-low hover:opacity-80 transition-opacity"
              onClick={() => signOut()}
              title="Çıkış yap"
            >
              <PIcon name="logout" />
            </button>
          </div>
          <WorkspaceList onSelect={setActiveWorkspace} />
        </div>
      )}
    </PorscheDesignSystemProvider>
  );
}
