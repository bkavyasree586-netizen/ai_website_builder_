import { useEffect } from 'react'
import {Routes,Route,useLocation,useNavigate} from 'react-router-dom'
import Home from './pages/Home'
import AuthPage from './pages/AuthPage'
import Pricing from './pages/Pricing'
import Projects from './pages/Projects'
import MyProject from './pages/MyProject'
import Preview from './pages/Preview'
import Community from './pages/Community'
import View from './pages/View'
import Settings from './pages/Settings'
import Navbar from './components/Navbar'
import RequireAuth from './components/RequireAuth'
import {Toaster} from 'sonner'
import { AUTH_EXPIRED_EVENT } from './lib/axios'

export default function App() {
  const location = useLocation()
  const { pathname } = location
  const navigate = useNavigate()
  const hideNavbar = ['/auth', '/login', '/projects/', '/preview/', '/view/'].some(p => pathname.startsWith(p))

  useEffect(() => {
    const handleAuthExpired = (event: Event) => {
      const from = `${location.pathname}${location.search}`
      const detail = (event as CustomEvent<{
        sessionExpired?: boolean;
        prompt?: string;
        checkoutPlan?: string;
      }>).detail
      navigate('/auth', {
        replace: true,
        state: {
          ...(from === '/auth' ? {} : { from }),
          ...(detail?.sessionExpired ? { sessionExpired: true } : {}),
          ...(detail?.prompt ? { prompt: detail.prompt } : {}),
          ...(detail?.checkoutPlan ? { checkoutPlan: detail.checkoutPlan } : {}),
        },
      })
    }

    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired)
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired)
  }, [location.pathname, location.search, navigate])

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#080b12] text-white">
      {!hideNavbar && <Navbar />}
      <Toaster theme="dark" position="top-right" />
      <Routes>
        <Route path='/' element={<Home />}/>
        <Route path='/auth' element={<AuthPage />}/>
        <Route path='/login' element={<AuthPage />}/>
        <Route path='/pricing' element={<Pricing/>}/>
        <Route path='/projects/:projectId' element={<RequireAuth><Projects/></RequireAuth>}/>
        <Route path='/projects' element={<RequireAuth><MyProject/></RequireAuth>} />
        <Route path='/settings' element={<RequireAuth><Settings/></RequireAuth>} />
        <Route path='/preview/:projectId' element={<RequireAuth><Preview/></RequireAuth>}/>
        <Route path='/preview/:projectId/:versionId' element={<RequireAuth><Preview/></RequireAuth>}/>
        <Route path='/community' element={<Community/>}/>
        <Route path='/view/:projectId' element={<View/>}/>
      </Routes>
    </div>
  )
}