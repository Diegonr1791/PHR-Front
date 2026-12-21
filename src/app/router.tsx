import { createBrowserRouter } from "react-router";

import { HealthPage } from "@/features/health/health-page";
import { NotFoundPage } from "@/pages/not-found-page";

export const router = createBrowserRouter([
  { path: "/", element: <HealthPage /> },
  { path: "*", element: <NotFoundPage /> },
]);
