/**
 * Gated routes. The app-level layout wraps every route in <AuthGate>, so this
 * group is simply a pathless parent for the signed-in screens.
 */

import { Outlet } from 'react-router-dom'

export default function ProtectedLayout() {
  return <Outlet />
}
