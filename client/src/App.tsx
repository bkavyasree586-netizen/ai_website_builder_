import {Routes,Route} from 'react-router-dom'
import Home from './pages/Home'
import Pricing from './pages/Pricing'
import Projects from './pages/Projects'
import MyProject from './pages/MyProject'
import Preview from './pages/Preview'
import Community from './pages/Community'
import View from './pages/View'
import Navbar from './components/Navbar'
import Example from './pages/Example'
import {useLocation} from 'react-router-dom'
import {Toaster} from 'sonner'

export default function App() {
  const { pathname } = useLocation()
  const hideNavbar = ['/projects/', '/preview/', '/view/'].some(p => pathname.startsWith(p))

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#080b12] text-white">
      {!hideNavbar && <Navbar />}
      <Toaster theme="dark" position="top-right" />
      <Routes>
        <Route path='/' element={<Home />}/>
        <Route path='/pricing' element={<Pricing/>}/>
        <Route path='/projects/:projectId' element={<Projects/>}/>
        <Route path='/projects' element={<MyProject/>} />
        <Route path='/preview/:projectId' element={<Preview/>}/>
        <Route path='/preview/:projectId/:versionId' element={<Preview/>}/>
        <Route path='/community' element={<Community/>}/>
        <Route path='/view/:projectId' element={<View/>}/>
        <Route path='/example' element={<Example/>}/>
      </Routes>
    </div>
  )
}