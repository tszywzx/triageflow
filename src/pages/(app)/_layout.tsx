/**
 * App boundary — auth + realtime data layer for every /(app) route.
 *
 * The whole app is gated: a signed-out visitor sees <AccessScreen />, never a
 * half-mounted Records socket or an empty board. The public landing page lives
 * outside this folder and stays static.
 */

import { Suspense, type ReactNode } from 'react'
import {
  AgentTools,
  AuthGate,
  DeepSpaceAuthProvider,
  RecordProvider,
  RecordScope,
  useAuthStatus,
} from 'deepspace'
import { AccessScreen } from '@/components/auth/AccessScreen'
import { AppShell } from '@/components/shell/AppShell'
import { useToast } from '@/components/ui'
import { APP_NAME, SCOPE_ID } from '@/constants'
import { schemas } from '@/schemas'

export default function AppLayout() {
  return (
    <DeepSpaceAuthProvider>
      <title>{APP_NAME} — live ED triage board</title>
      <AuthGate fallback={<AccessScreen />} redirectOnSignOut="/">
        <AuthBoot>
          <AppShell />
        </AuthBoot>
      </AuthGate>
    </DeepSpaceAuthProvider>
  )
}

/**
 * Waits for auth to resolve, then mounts the data layer. Distinct from the SDK's
 * `AuthGate`, which gates access; inside the gate the client is always signed in,
 * so the provider does not accept anonymous sockets.
 */
function AuthBoot({ children }: { children: ReactNode }) {
  const { isLoaded } = useAuthStatus()
  const { error, warning } = useToast()

  if (!isLoaded) {
    return <div aria-busy="true" className="fixed inset-0 bg-background" />
  }

  return (
    <RecordProvider
      onWriteError={(writeError) =>
        writeError.kind === 'permission'
          ? warning(writeError.title, writeError.detail)
          : error(writeError.title, writeError.detail)
      }
    >
      <RecordScope roomId={SCOPE_ID} schemas={schemas}>
        <AgentTools />
        <Suspense fallback={<div className="grid h-screen place-items-center text-sm text-muted-foreground">Loading board…</div>}>
          {children}
        </Suspense>
      </RecordScope>
    </RecordProvider>
  )
}
