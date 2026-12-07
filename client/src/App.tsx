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

export default function App(){
  return<>
    <div className="relative min-h-screen overflow-hidden bg-[#080b12] text-white">

      <Navbar/>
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
  </>
}