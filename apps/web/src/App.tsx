import { parseInviteToken } from '@amigo/shared/links';
import { strings } from '@amigo/shared/strings';
import { lazy, Suspense, type ReactNode } from 'react';
import { Layout } from './components/Layout';
import { DeleteAccountPage } from './pages/DeleteAccount';
import { LandingPage } from './pages/Landing';
import { NotFoundPage } from './pages/NotFound';
import { PrivacyPage } from './pages/Privacy';

// Supabase y zod solo se cargan en las vistas que los usan
const InvitePage = lazy(() => import('./pages/Invite').then((m) => ({ default: m.InvitePage })));
const LoginPage = lazy(() => import('./pages/Login').then((m) => ({ default: m.LoginPage })));
const GroupsPage = lazy(() => import('./pages/Groups').then((m) => ({ default: m.GroupsPage })));
const NewGroupPage = lazy(() => import('./pages/NewGroup').then((m) => ({ default: m.NewGroupPage })));
const GroupPage = lazy(() => import('./pages/Group').then((m) => ({ default: m.GroupPage })));
const ManagePage = lazy(() => import('./pages/Manage').then((m) => ({ default: m.ManagePage })));

const GROUP_PATH = /^\/grupos\/([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})(\/administrar)?$/;

function route(path: string): ReactNode {
  if (path === '/') return <LandingPage />;
  if (path === '/privacidad') return <PrivacyPage />;
  if (path === '/eliminar-cuenta') return <DeleteAccountPage />;
  if (path === '/entrar') return <LoginPage />;
  if (path === '/grupos') return <GroupsPage />;
  if (path === '/grupos/nuevo') return <NewGroupPage />;

  const group = GROUP_PATH.exec(path);
  if (group?.[1]) return group[2] ? <ManagePage groupId={group[1]} /> : <GroupPage groupId={group[1]} />;

  const token = path.startsWith('/r/') ? parseInviteToken(path) : null;
  return token ? <InvitePage token={token} /> : <NotFoundPage />;
}

/** Pocas rutas y sin navegación interna: no hace falta una librería de rutas. */
export default function App() {
  return (
    <Suspense
      fallback={
        <Layout>
          <p className="muted center">{strings.common.loading}</p>
        </Layout>
      }
    >
      {route(window.location.pathname.replace(/\/+$/, '') || '/')}
    </Suspense>
  );
}
