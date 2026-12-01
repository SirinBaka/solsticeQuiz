import type { ReactNode } from "react";
import { Outlet, useLocation } from "react-router-dom";

export function RouteMotion({ children, className = "" }: { children?: ReactNode; className?: string }) {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className={`motion-route min-w-0 ${className}`}>
      {children ?? <Outlet />}
    </div>
  );
}
