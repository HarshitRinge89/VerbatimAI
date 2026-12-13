import './App.css';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import Content from './Content';
import './index.css';
import { useState } from 'react';
import { Route, Routes } from 'react-router-dom';

function Dashboard(){
  const [isOpen,setIsOpen]=useState(false);
    const toggleSideBar=()=>{
      setIsOpen(prev=>!prev);
    };
    const closeSidebar=()=>{
      setIsOpen(false);
    };
    const [activeTab, setActiveTab] = useState("Home");
  return(
    <div className={`app-shell ${isOpen?'sidebar-open':''}`}>
      <Navbar toggleSideBar={toggleSideBar}/>
      {isOpen && (
        <button
          className="sidebar-backdrop"
          onClick={closeSidebar}
          aria-label="Close sidebar"
          type="button"
        />
      )}
      <div className="app-layout">
        <Sidebar 
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        closeSidebar={closeSidebar}        
        />
        <Content activeTab={activeTab}/>
      </div>
    </div>
  );
}
function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard/>}/>
      <Route path="/login" element={<Login/>}/>
      <Route path="/signup" element={<Signup/>}/>
    </Routes>
  );
}
export default App;