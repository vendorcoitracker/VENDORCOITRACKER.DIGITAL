import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuthState } from '../hooks/useAuthState'

const RequireAuth = () => {
  const session = useAuthState()
  const location = useLocation()

  if (!session) {
    const nextPath = `${location.pathname}${location.search}`
    return <Navigate replace to={`/login?mode=signin&next=${encodeURIComponent(nextPath)}`} />
  }

  return <Outlet />
}

export default RequireAuth
