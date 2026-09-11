import React from 'react';
import { Compass, Flame, History, Bot, Settings as SettingsIcon } from 'lucide-react';

export default function Navigation({ activeTab, setActiveTab, activeShift }) {
  const navItems = [
    { id: 'shift', label: 'Shift Tracker', icon: Compass },
    { id: 'history', label: 'Shift History', icon: History },
    { id: 'demand', label: 'Rush Spots', icon: Flame },
    { id: 'ai', label: 'Gemini AI', icon: Bot },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <nav className="bottom-nav">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = activeTab === item.id;
        return (
          <button
            key={item.id}
            className={`nav-item ${isActive ? 'active' : ''}`}
            onClick={() => setActiveTab(item.id)}
          >
            <div className="nav-icon-wrapper">
              <Icon size={20} className="nav-icon" />
              {item.id === 'shift' && activeShift && (
                <span className="nav-badge">ON</span>
              )}
            </div>
            <span>{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
