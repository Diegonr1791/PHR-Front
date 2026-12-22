import { createBrowserRouter, type RouteObject } from "react-router";

import { AppLayout } from "@/app/layout/app-layout";
import { ComingSoonPage } from "@/components/coming-soon-page";
import { AdminUsersPage } from "@/features/admin/users-page";
import { RequireAdmin, RequireReadyAccount, RequireSession } from "@/features/auth/guards";
import { PENDING_ROUTES } from "@/features/auth/routes";
import { HealthPage } from "@/features/health/health-page";
import { HistoryPage } from "@/features/history/history-page";
import { ProfilePage } from "@/features/profile/profile-page";
import { NotFoundPage } from "@/pages/not-found-page";

export const routes: RouteObject[] = [
  // Públicas
  { path: "/estado", element: <HealthPage /> },
  {
    path: "/ingresar",
    element: (
      <ComingSoonPage
        title="Ingresar"
        description="La pantalla de ingreso llega en el próximo paso."
      />
    ),
  },
  {
    path: "/registro",
    element: (
      <ComingSoonPage title="Crear cuenta" description="El registro llega en el próximo paso." />
    ),
  },
  // Con sesión
  {
    element: <RequireSession />,
    children: [
      {
        path: PENDING_ROUTES.consent,
        element: (
          <ComingSoonPage
            title="Antes de seguir"
            description="La pantalla de consentimiento llega en el próximo paso."
          />
        ),
      },
      {
        path: PENDING_ROUTES.password,
        element: (
          <ComingSoonPage
            title="Cambiá tu contraseña"
            description="El cambio de contraseña llega en el paso 3."
          />
        ),
      },
      {
        element: <RequireReadyAccount />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { index: true, element: <HistoryPage /> },
              { path: "perfil", element: <ProfilePage /> },
              {
                element: <RequireAdmin />,
                children: [{ path: "admin/usuarios", element: <AdminUsersPage /> }],
              },
            ],
          },
        ],
      },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
];

export const router = createBrowserRouter(routes);
