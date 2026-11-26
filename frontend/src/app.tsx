import { Route, Routes } from 'react-router-dom'

import { RequireAuth } from './auth/require-auth'
import { initialPasswordPath, loginPath } from './auth/routes'
import { AppShell } from './layout/app-shell'
import { hiddenRoutes, navSections, publicRoutes } from './layout/nav-config'
import { SiteShell } from './layout/site-shell'
import { DefinirSenhaPage } from './pages/definir-senha'
import { LoginPage } from './pages/login'

const routes = [
  ...navSections.flatMap((section) =>
    section.items.map((item) => ({
      path: item.path,
      permission: item.permission ?? section.permission,
      element: item.element,
    })),
  ),
  ...hiddenRoutes,
]

export function App() {
  return (
    <Routes>
      <Route element={<SiteShell />}>
        {publicRoutes.map((route) => (
          <Route key={route.path} path={route.path} element={route.element} />
        ))}
      </Route>
      <Route path={loginPath} element={<LoginPage />} />
      <Route
        path={initialPasswordPath}
        element={
          <RequireAuth>
            <DefinirSenhaPage />
          </RequireAuth>
        }
      />
      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        {routes.map((route) => (
          <Route
            key={route.path}
            path={route.path}
            element={<RequireAuth permission={route.permission}>{route.element}</RequireAuth>}
          />
        ))}
      </Route>
    </Routes>
  )
}
