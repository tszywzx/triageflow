/**
 * Client-side bridge to the worker's server actions.
 *
 * Every board mutation goes through one of these POSTs. The action verifies
 * the caller's JWT, resolves their app role, and writes the record + audit row
 * with RBAC bypassed on the worker side. The action's response is the only
 * signal the UI needs; subscribed screens update from the DO broadcast.
 */

import { getAuthToken } from 'deepspace'

interface ActionEnvelope<T> {
  success: boolean
  data?: T
  error?: string
  code?: string
}

export class ActionError extends Error {
  readonly code: string | undefined
  readonly status: number

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = 'ActionError'
    this.status = status
    this.code = code
  }
}

export async function callAction<T>(
  name: string,
  params: Record<string, unknown>,
): Promise<T> {
  const token = await getAuthToken()
  if (!token) throw new ActionError('Your session expired. Sign in again.', 401)

  const response = await fetch(`/api/actions/${encodeURIComponent(name)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  })

  let payload: ActionEnvelope<T> | null = null
  try {
    payload = (await response.json()) as ActionEnvelope<T>
  } catch {
    // A non-JSON body means the worker failed before the action ran.
  }

  if (!response.ok || !payload?.success) {
    const message =
      payload?.error ??
      (response.ok ? 'The request was rejected.' : `Request failed (${response.status}).`)
    throw new ActionError(message, response.status, payload?.code)
  }

  return payload.data as T
}

export function actionErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message
  return 'Something went wrong. Try again.'
}
