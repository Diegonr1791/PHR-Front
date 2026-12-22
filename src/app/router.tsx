import { createBrowserRouter, type RouteObject } from "react-router";

import { AppLayout } from "@/app/layout/app-layout";
import { ComingSoonPage } from "@/components/coming-soon-page";
import { AdminUsersPage } from "@/features/admin/users-page";
import { ConsentPage } from "@/features/auth/consent-page";
import {
  RequireAdmin,
  RequireGuest,
  RequireReadyAccount,
  RequireSession,
} from "@/features/auth/guards";
import { LoginPage } from "@/features/auth/login-page";
import { RegisterPage } from "@/features/auth/register-page";
import { PENDING_ROUTES } from "@/features/auth/routes";
import { HealthPage } from "@/features/health/health-page";
import { HistoryPage } from "@/features/history/history-page";
import { ProfilePage } from "@/features/profile/profile-page";
import { NotFoundPage } from "@/pages/not-found-page";

export const routes: RouteObject[] = [
  // Públicas
  { path: "/estado", element: <HealthPage /> },
  {
    element: <RequireGuest />,
    children: [
      { path: "/ingresar", element: <LoginPage /> },
      { path: "/registro", element: <RegisterPage /> },
    ],
  },
  // Con sesión
  {
    element: <RequireSession />,
    children: [
      { path: PENDING_ROUTES.consent, element: <ConsentPage /> },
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
