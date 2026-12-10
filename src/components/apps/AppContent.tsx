import type { WindowInstance } from '../../types/window';
import { AppPlaceholder } from '../window/AppPlaceholder';
import { AboutApp } from './AboutApp';
import { DocumentsApp } from './DocumentsApp';
import { ProjectsApp } from './ProjectsApp';
import { SettingsApp } from './SettingsApp';
import { TextEditorApp } from './TextEditorApp';

interface AppContentProps {
  win: WindowInstance;
  isMobile: boolean;
}

export function AppContent({ win, isMobile }: AppContentProps) {
  return (
    <div className="@container h-full w-full overflow-hidden">
      {win.appId === 'projects' && <ProjectsApp payload={win.payload} />}
      {win.appId === 'about' && <AboutApp />}
      {win.appId === 'documents' && <DocumentsApp isMobile={isMobile} />}
      {win.appId === 'text-editor' && <TextEditorApp />}
      {win.appId === 'settings' && <SettingsApp isMobile={isMobile} />}
      {win.appId === 'admin' && <AppPlaceholder appId="admin" />}
    </div>
  );
}
