import React from 'react'
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { LogOut, Trophy, Shield, LayoutDashboard, User, Loader2 } from 'lucide-react'
import { Toaster } from 'sonner'

const Layout = () => {
  const { user, profile, signOut } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [logoutLoading, setLogoutLoading] = React.useState(false)

  const handleLogout = async () => {
    try {
      setLogoutLoading(true)
      await signOut()
      // Hard redirect to the root for total reset
      window.location.assign('/')
    } catch (error) {
      console.error('Logout error:', error)
      window.location.assign('/')
    }
  }

  const isActive = (path) => location.pathname === path

  return (
    <div className="min-h-screen">
      <Toaster position="top-right" theme="dark" richColors />
      
      <nav className="bg-surface sticky top-0 z-50 border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center gap-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center shadow-sm">
                  <Trophy className="w-5 h-5 text-white" />
                </div>
                <span className="text-xl font-bold text-text-main tracking-tight">DigitalHeroes</span>
              </Link>

              {user && (
                <div className="hidden md:flex items-center gap-2">
                  {profile?.role === 'user' && (
                    <Link 
                      to="/dashboard" 
                      className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        isActive('/dashboard') ? 'bg-primary/10 text-primary' : 'text-text-muted hover:text-text-main hover:bg-slate-50'
                      }`}
                    >
                      <LayoutDashboard className="w-4 h-4" />
                      Dashboard
                    </Link>
                  )}
                  {profile?.role === 'admin' && (
                    <Link 
                      to="/admin" 
                      className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                        isActive('/admin') ? 'bg-emerald-50 text-emerald-600' : 'text-text-muted hover:text-text-main hover:bg-slate-50'
                      }`}
                    >
                      <Shield className="w-4 h-4" />
                      Admin Command
                    </Link>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center gap-4">
              {user ? (
                <div className="flex items-center gap-4">
                  <div className="hidden sm:flex flex-col items-end">
                    <span className="text-sm font-semibold text-text-main">{user.email}</span>
                    <span className="text-[10px] text-text-muted uppercase tracking-wider font-bold">{profile?.role || 'user'}</span>
                  </div>
                  <button 
                    onClick={handleLogout}
                    disabled={logoutLoading}
                    className="p-2 hover:bg-red-50 text-red-500 rounded-lg transition-colors border border-transparent hover:border-red-100 disabled:opacity-50"
                    title="Logout"
                  >
                    {logoutLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <LogOut className="w-5 h-5" />}
                  </button>
                </div>
              ) : (
                <Link to="/login" className="btn-primary py-2 px-4 text-sm">
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Outlet />
      </main>
    </div>
  )
}

export default Layout
