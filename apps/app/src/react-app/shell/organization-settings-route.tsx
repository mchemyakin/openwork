/** @jsxImportSource react */
import type { ReactNode } from "react"

/** Organization settings were a cloud (Den) feature. Removed in the local-only
 * fork; the surface is a pass-through and the durable runtime never activates. */
export function organizationRuntime(_location: { pathname: string; state: unknown }, _desktop: boolean): boolean {
  return false
}

export function OrganizationSurface({ children, durable: _durable }: { children?: ReactNode; durable?: boolean }) {
  return <>{children}</>
}