import React, { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { Home, CircleDollarSign, ShoppingCart, Boxes, LogOut, Egg, Menu, X, Trash2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

function Layout({ children }) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [isSidebarOpen, setIsSidebarOpen] = useState(true)

  const handleLogout = async () => {
    await signOut()
    navigate('/login')
  }

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen)
  }

  const navItems = [
    { path: '/', icon: Home, label: 'Home' },
    { path: '/expenses', icon: CircleDollarSign, label: 'Expenses' },
    { path: '/sales', icon: ShoppingCart, label: 'Sales' },
    { path: '/batches', icon: Boxes, label: 'Batches' },
    { path: '/recycle-bin', icon: Trash2, label: 'Recycle Bin' },
  ]

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Hamburger Menu Button */}
              <button
                onClick={toggleSidebar}
                className="hidden sm:flex p-2 text-gray-600 hover:text-farm-green-600 hover:bg-farm-green-50 rounded-lg transition-colors"
                title={isSidebarOpen ? 'Close menu' : 'Open menu'}
              >
                {isSidebarOpen ? (
                  <X className="h-6 w-6" />
                ) : (
                  <Menu className="h-6 w-6" />
                )}
              </button>
              
              <div className="bg-farm-green-500 p-2 rounded-lg">
                <Egg className="h-6 w-6 text-white" />
              </div>
              <h1 className="text-xl font-bold text-gray-900">Farm Tracker</h1>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600 hidden sm:block">
                {user?.email}
              </span>
              <button
                onClick={handleLogout}
                className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Logout"
              >
                <LogOut className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main 
        className={`transition-all duration-300 ease-in-out max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 ${
          isSidebarOpen ? 'sm:ml-64' : 'sm:ml-0'
        }`}
      >
        {children}
      </main>

      {/* Bottom Navigation (Mobile) */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 sm:hidden z-20">
        <div className="grid grid-cols-4 h-16">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-1 transition-colors ${
                  isActive
                    ? 'text-farm-green-600 bg-farm-green-50'
                    : 'text-gray-600 hover:text-gray-900'
                }`
              }
            >
              <item.icon className="h-5 w-5" />
              <span className="text-xs font-medium">{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Side Navigation (Desktop) */}
      <nav 
        className={`hidden sm:block fixed left-0 top-16 bottom-0 w-64 bg-white border-r border-gray-200 overflow-y-auto z-20 transition-transform duration-300 ease-in-out ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-4 space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={() => setIsSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-farm-green-50 text-farm-green-700 font-medium'
                    : 'text-gray-700 hover:bg-gray-50'
                }`
              }
            >
              <item.icon className="h-5 w-5" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </div>
      </nav>

      {/* Overlay for closing sidebar when clicking outside (optional) */}
      {isSidebarOpen && (
        <div 
          className="hidden sm:block fixed inset-0 bg-black bg-opacity-0 z-10"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}
    </div>
  )
}

export default Layout
