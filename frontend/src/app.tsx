import { Route, Routes } from 'react-router-dom'

import { RequireAuth } from './auth/require-auth'
import { initialPasswordPath, loginPath } from './auth/routes'
import { AppShell } from './layout/app-shell'
import { hiddenRoutes, navSections } from './layout/nav-config'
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
