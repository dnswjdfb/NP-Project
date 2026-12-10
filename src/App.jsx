import { useCallback, useState } from 'react';
import AuthScreen from './components/AuthScreen';
import Header from './components/Header';
import HomeScreen from './components/HomeScreen';
import GameScreen from './components/GameScreen';
import ResultScreen from './components/ResultScreen';
import RankingScreen from './components/RankingScreen';
import StatsScreen from './components/StatsScreen';
import { getSession, logout } from './api/auth';

// 화면 흐름: auth → home → game → result → (ranking / stats)
export default function App() {
  const [user, setUser] = useState(getSession);
  const [screen, setScreen] = useState('home');
  const [category, setCategory] = useState(null);
  const [difficulty, setDifficulty] = useState('easy');
  const [game, setGame] = useState(null); // 방금 끝난 판의 결과
  const [round, setRound] = useState(0); // 같은 장르 재시작 시 GameScreen 초기화용

  const go = useCallback((s) => {
    setScreen(s);
    window.scrollTo({ top: 0 });
  }, []);

  const start = useCallback(
    (key, level) => {
      setCategory(key);
      setDifficulty(level);
      setRound((r) => r + 1);
      go('game');
    },
    [go]
  );

  const finish = useCallback(
    (g) => {
      setGame(g);
      go('result');
    },
    [go]
  );

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setScreen('home');
  };

  if (!user) return <AuthScreen onLogin={setUser} />;

  return (
    <div className="app">
      <Header
        user={user}
        screen={screen}
        onHome={() => go('home')}
        onRanking={() => go('ranking')}
        onStats={() => go('stats')}
        onLogout={handleLogout}
      />
      <main className="main">
        {screen === 'home' && <HomeScreen user={user} onStart={start} />}
        {screen === 'game' && (
          <GameScreen
            key={round}
            category={category}
            difficulty={difficulty}
            onFinish={finish}
            onQuit={() => go('home')}
          />
        )}
        {screen === 'result' && game && (
          <ResultScreen
            key={game.id}
            user={user}
            game={game}
            onRetry={() => start(category, difficulty)}
            onHome={() => go('home')}
            onRanking={() => go('ranking')}
          />
        )}
        {screen === 'ranking' && <RankingScreen user={user} />}
        {screen === 'stats' && <StatsScreen user={user} onPlay={() => go('home')} />}
      </main>
      <footer className="footer container">
        노티의 음악퀴즈 · 미리듣기 음원과 앨범 커버 제공: Apple iTunes · 현재 목업 서버(브라우저 저장소)로 동작 중
      </footer>
    </div>
  );
}
