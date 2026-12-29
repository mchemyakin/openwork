import { FEATURES } from "@openwork/features/registry"
import { useMemo } from "react"

export type OrgFeatureOptions = {
  desktopOnly?: boolean
  active?: boolean
  memberScope?: string
}

export type OrgFeatureState = {
  enabled: boolean
  data: boolean | undefined
  ready: boolean
  resolved: boolean
  isLoading: boolean
  isError: boolean
}

type FeatureDeclaration = { default: boolean }

function localFeatureDefault(name: string): boolean | undefined {
  const feature = (FEATURES as Record<string, FeatureDeclaration | undefined>)[name]
  return feature?.default
}

export async function readVerifiedMemberOrgFeature(
  _queryClient?: unknown,
  _member?: unknown,
  _feature?: string,
): Promise<boolean> {
  return false
}

export function useOrgFeatureState(name: string, _options: OrgFeatureOptions = {}): OrgFeatureState {
  const data = localFeatureDefault(name)
  return useMemo(() => ({
    enabled: data === true,
    data,
    ready: true,
    resolved: data !== undefined,
    isLoading: false,
    isError: false,
  }), [data])
}

export function useOrgFeature(name: string, options: OrgFeatureOptions = {}): boolean {
  return useOrgFeatureState(name, options).enabled
}