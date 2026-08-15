import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('queueit_token') || null);
  const [loading, setLoading] = useState(true);
  const [activeTicket, setActiveTicket] = useState(() => {
    const saved = localStorage.getItem('queueit_active_ticket');
    return saved ? JSON.parse(saved) : null;
  });

  // Set default axios header
  if (token) {
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete axios.defaults.headers.common['Authorization'];
  }

  // Load user profile on mount
  useEffect(() => {
    const loadUser = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const res = await axios.get('/api/auth/me');
        if (res.data.success) {
          setUser(res.data.user);
        }
      } catch (err) {
        console.error('Failed to load user profile:', err);
        logout();
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, [token]);

  // Persist active ticket
  useEffect(() => {
    if (activeTicket) {
      localStorage.setItem('queueit_active_ticket', JSON.stringify(activeTicket));
    } else {
      localStorage.removeItem('queueit_active_ticket');
    }
  }, [activeTicket]);

  const login = async (email, password) => {
    const res = await axios.post('/api/auth/login', { email, password });
    if (res.data.success) {
      setToken(res.data.token);
      setUser(res.data.user);
      localStorage.setItem('queueit_token', res.data.token);
      return res.data;
    }
  };

  const register = async (userData) => {
    const res = await axios.post('/api/auth/register', userData);
    if (res.data.success) {
      setToken(res.data.token);
      setUser(res.data.user);
      localStorage.setItem('queueit_token', res.data.token);
      return res.data;
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('queueit_token');
    delete axios.defaults.headers.common['Authorization'];
  };

  const quickSwitchRole = async (role) => {
    try {
      setLoading(true);
      const res = await axios.post('/api/auth/demo-login', { role });
      if (res.data.success) {
        setToken(res.data.token);
        setUser(res.data.user);
        localStorage.setItem('queueit_token', res.data.token);
        return res.data.user;
      }
    } catch (err) {
      console.error('Error switching demo role:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        role: user ? user.role : 'guest',
        isAuthenticated: !!user,
        login,
        register,
        logout,
        quickSwitchRole,
        activeTicket,
        setActiveTicket,
        setUser
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
