import {
  createContext,
  type PropsWithChildren,
  useEffect,
  useContext,
  useMemo,
} from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiFetch, writeCsrfToken } from './api'
import type { SessionUser } from './types'

type AuthContextValue = {
  user: SessionUser | null
  loading: boolean
  login: (payload: { email: string; password: string }) => Promise<SessionUser>
  register: (payload: {
    email: string
    password: string
    fullName: string
    role: string
    organizationName?: string
  }) => Promise<SessionUser>
  logout: () => Promise<void>
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient()
  const sessionQuery = useQuery({
    queryKey: ['session'],
    queryFn: () => apiFetch<SessionUser | null>('/auth/me'),
  })

  const loginMutation = useMutation({
    mutationFn: (payload: { email: string; password: string }) =>
      apiFetch<SessionUser>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (user) => {
      writeCsrfToken(user.csrfToken)
      queryClient.setQueryData(['session'], user)
    },
  })

  useEffect(() => {
    writeCsrfToken(sessionQuery.data?.csrfToken)
  }, [sessionQuery.data?.csrfToken])

  const registerMutation = useMutation({
    mutationFn: (payload: {
      email: string
      password: string
      fullName: string
      role: string
      organizationName?: string
    }) =>
      apiFetch<SessionUser>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (user) => {
      writeCsrfToken(user.csrfToken)
      queryClient.setQueryData(['session'], user)
    },
  })

  const logoutMutation = useMutation({
    mutationFn: () => apiFetch<{ ok: boolean }>('/auth/logout', { method: 'POST', body: '{}' }),
    onSuccess: () => {
      writeCsrfToken(undefined)
      queryClient.setQueryData(['session'], null)
      queryClient.invalidateQueries()
    },
  })

  const value = useMemo<AuthContextValue>(
    () => ({
      user: sessionQuery.data ?? null,
      loading: sessionQuery.isLoading,
      login: async (payload) => loginMutation.mutateAsync(payload),
      register: async (payload) => registerMutation.mutateAsync(payload),
      logout: async () => {
        await logoutMutation.mutateAsync()
      },
      refresh: async () => {
        const next = await queryClient.fetchQuery({
          queryKey: ['session'],
          queryFn: () => apiFetch<SessionUser | null>('/auth/me'),
        })
        writeCsrfToken(next?.csrfToken)
      },
    }),
    [loginMutation, logoutMutation, queryClient, registerMutation, sessionQuery.data, sessionQuery.isLoading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
