import { createBrowserRouter, type RouteObject } from "react-router";

import { AppLayout, WIDE_LAYOUT } from "@/app/layout/app-layout";
import { AdminUserDetailPage } from "@/features/admin/user-detail-page";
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
import { ComparePage } from "@/features/evolution/compare-page";
import { HealthPage } from "@/features/health/health-page";
import { HistoryPage } from "@/features/history/history-page";
import { EditVisitPage, NewVisitPage } from "@/features/medication/visit-form-page";
import { VisitPage } from "@/features/medication/visit-page";
import { ChangePasswordPage } from "@/features/profile/change-password-page";
import { ProfilePage } from "@/features/profile/profile-page";
import { NewStudyPage } from "@/features/studies/new-study-page";
import { ReviewPage } from "@/features/studies/review-page";
import { StudyPage } from "@/features/studies/study-page";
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
      { path: PENDING_ROUTES.password, element: <ChangePasswordPage /> },
      {
        element: <RequireReadyAccount />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { index: true, element: <HistoryPage />, handle: WIDE_LAYOUT },
              { path: "estudios/nuevo", element: <NewStudyPage key="new" /> },
              { path: "estudios/comparar", element: <ComparePage /> },
              { path: "estudios/:studyId", element: <StudyPage /> },
              {
                path: "estudios/:studyId/revisar",
                element: <ReviewPage />,
                handle: WIDE_LAYOUT,
              },
              { path: "medicacion/nueva", element: <NewVisitPage />, handle: WIDE_LAYOUT },
              { path: "medicacion/:visitId", element: <VisitPage /> },
              {
                path: "medicacion/:visitId/corregir",
                element: <EditVisitPage />,
                handle: WIDE_LAYOUT,
              },
              { path: "perfil", element: <ProfilePage /> },
              {
                element: <RequireAdmin />,
                children: [
                  { path: "admin/usuarios", element: <AdminUsersPage /> },
                  { path: "admin/usuarios/:userId", element: <AdminUserDetailPage /> },
                ],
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
