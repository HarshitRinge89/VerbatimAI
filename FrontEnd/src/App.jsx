
import './App.css';
import './index.css';

import { useState } from 'react';
import { Route, Routes } from 'react-router-dom';

import Login from './pages/login';
import Signup from './pages/signup';
import Sidebar from './Sidebar';
import Navbar from './Navbar';
import Content from './Content';

function Dashboard() {
    const [isOpen, setIsOpen] = useState(false);
    const [activeTab, setActiveTab] = useState("Home");

    const [username, setUsername] = useState("Guest");

    return (
        <div className={`app-shell ${isOpen ? 'sidebar-open' : ''}`}>
            <Navbar
                toggleSideBar={() => setIsOpen(prev => !prev)}
                username={username}
            />

            <div className="app-layout">
                <Sidebar
                    activeTab={activeTab}
                    onSelectTab={setActiveTab}
                    closeSidebar={() => setIsOpen(false)}
                />

                <Content activeTab={activeTab} />
            </div>
        </div>
    );
}
function App() {
  return (
    <Routes>
      <Route path="/" element={<Dashboard />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
    </Routes>
  );
}

export default App;
