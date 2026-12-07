import React, { useEffect, useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { Navbar } from './components/Navbar.jsx';
import { Card, EmptyState } from './components/UI.jsx';
import { getSocket } from './lib/socket.js';
import { AdminPage } from './pages/AdminPage.jsx';
import { CreateRoomPage } from './pages/CreateRoomPage.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { LeaderboardPage } from './pages/LeaderboardPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { PracticePage } from './pages/PracticePage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { RacePage } from './pages/RacePage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { SubmitTextPage } from './pages/SubmitTextPage.jsx';

const NICKNAME_STORAGE_KEY = 'typerace_nickname';

function AppShell({ nickname, onNicknameChange, connectionStatus }) {
  const location = useLocation();

  return (
    <>
      <Navbar
        nickname={nickname.trim()}
        connectionStatus={connectionStatus}
      />

      <main className="app-main">
        <div key={location.pathname} className="page-enter">
          <Routes>
            <Route
              path="/"
              element={
                <HomePage
                  nickname={nickname}
                  onNicknameChange={onNicknameChange}
                  connectionStatus={connectionStatus}
                />
              }
            />

            <Route
              path="/race/:roomId"
              element={
                <RacePage
                  nickname={nickname}
                  onNicknameChange={onNicknameChange}
                  connectionStatus={connectionStatus}
                />
              }
            />

            <Route
              path="/room/new"
              element={
                <CreateRoomPage
                  nickname={nickname}
                  onNicknameChange={onNicknameChange}
                />
              }
            />

            <Route
              path="/practice"
              element={<PracticePage nickname={nickname} />}
            />

            <Route
              path="/leaderboard"
              element={<LeaderboardPage />}
            />

            <Route
              path="/login"
              element={<LoginPage />}
            />

            <Route
              path="/register"
              element={<RegisterPage />}
            />

            <Route
              path="/signup"
              element={<RegisterPage />}
            />

            <Route
              path="/admin/login"
              element={<LoginPage initialMode="admin" />}
            />

            <Route
              path="/admin/signup"
              element={<RegisterPage initialRole="ADMIN" />}
            />

            <Route
              path="/u/:username"
              element={<ProfilePage />}
            />

            <Route
              path="/texts/submit"
              element={<SubmitTextPage />}
            />

            <Route
              path="/admin"
              element={<AdminPage />}
            />

            <Route
              path="*"
              element={
                <div className="container">
                  <Card>
                    <EmptyState
                      title="Route not found"
                      description="The arena page you requested does not exist."
                      action={
                        <Link
                          to="/"
                          className="btn btn-primary btn-sm"
                        >
                          Back to Home
                        </Link>
                      }
                    />
                  </Card>
                </div>
              }
            />
          </Routes>
        </div>
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <span>
            <strong style={{ color: 'var(--text)' }}>
              TypeRace
            </strong>{' '}
            · Competitive Multiplayer Typing Arena
          </span>

          <span>
            Server-verified Net WPM · 200ms keystroke batching · Built for
            360px+ · Ready to Race
          </span>
        </div>
      </footer>
    </>
  );
}

export function App() {
  const [nickname, setNickname] = useState(() => {
    try {
      return localStorage.getItem(NICKNAME_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const [connectionStatus, setConnectionStatus] = useState('offline');

  const handleNicknameChange = (next) => {
    setNickname(next);
    try {
      localStorage.setItem(NICKNAME_STORAGE_KEY, next);
    } catch {
      // Ignore storage failures in restricted contexts.
    }
  };

  useEffect(() => {
    const socket = getSocket();

    const onConnect = () => setConnectionStatus('connected');
    const onDisconnect = () => setConnectionStatus('offline');
    const onConnectError = () => setConnectionStatus('offline');

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);

    setConnectionStatus('connecting');
    socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
    };
  }, []);

  return (
    <BrowserRouter>
      <AppShell
        nickname={nickname}
        onNicknameChange={handleNicknameChange}
        connectionStatus={connectionStatus}
      />
    </BrowserRouter>
  );
}

export default App;
