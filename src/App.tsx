import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import HomePage         from './pages/HomePage'
import AuthPage         from './pages/AuthPage'
import LobbyPage        from './pages/LobbyPage'
import WaitingRoomPage  from './pages/WaitingRoomPage'
import ScenarioEditor   from './components/editor/ScenarioEditor'
import ProfilePage      from './pages/ProfilePage'
import MarketPage       from './pages/MarketPage'
import MarketDetailPage from './pages/MarketDetailPage'
import GamePage         from './pages/GamePage'

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isLoggedIn = useAuthStore(s => s.isLoggedIn)
  if (!isLoggedIn) return <Navigate to="/" replace />
  return <>{children}</>
}

export default function App() {
  const isLoggedIn = useAuthStore(s => s.isLoggedIn)

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={isLoggedIn ? <Navigate to="/lobby" replace /> : <HomePage />}
        />
        <Route
          path="/auth"
          element={isLoggedIn ? <Navigate to="/lobby" replace /> : <AuthPage />}
        />
        <Route
          path="/lobby"
          element={<ProtectedRoute><LobbyPage /></ProtectedRoute>}
        />
        <Route
          path="/room/:roomId"
          element={<ProtectedRoute><WaitingRoomPage /></ProtectedRoute>}
        />
        <Route
          path="/editor"
          element={<ProtectedRoute><ScenarioEditor /></ProtectedRoute>}
        />
        <Route
          path="/profile"
          element={<ProtectedRoute><ProfilePage /></ProtectedRoute>}
        />
        <Route
          path="/market"
          element={<ProtectedRoute><MarketPage /></ProtectedRoute>}
        />
        <Route
          path="/market/:id"
          element={<ProtectedRoute><MarketDetailPage /></ProtectedRoute>}
        />
        <Route
          path="/game/:roomId"
          element={<ProtectedRoute><GamePage /></ProtectedRoute>}
        />
      </Routes>
    </BrowserRouter>
  )
}
