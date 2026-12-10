import { useState } from 'react';
import { login, register } from '../api/auth';
import Host from './Host';

export default function AuthScreen({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = mode === 'login' ? await login(name, pw) : await register(name, pw);
      onLogin(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (m) => {
    setMode(m);
    setError('');
  };

  const line = error
    ? error
    : mode === 'login'
      ? '어서 와. 오늘 밤은 어떤 노래를 맞혀 볼까?'
      : '처음 왔구나. 이름이랑 비밀번호만 정하면 돼.';

  return (
    <div className="auth">
      <section className="auth__stage">
        <Host text={line} mood={error ? 'sad' : 'wave'} size={180} layout="stack" />
      </section>

      <section className="auth__panel">
        <p className="eyebrow">Late Night Listening Quiz</p>
        <h1 className="auth__title">노티의 음악퀴즈</h1>
        <p className="auth__lead">30초를 듣고, 제목을 맞혀 보세요. K-POP부터 J-POP, 힙합, 팝까지.</p>

        <div className="seg" role="tablist">
          <button type="button" role="tab" aria-selected={mode === 'login'} onClick={() => switchMode('login')}>
            로그인
          </button>
          <button type="button" role="tab" aria-selected={mode === 'register'} onClick={() => switchMode('register')}>
            회원가입
          </button>
        </div>

        <form className="form" onSubmit={submit}>
          <label className="field">
            <span>아이디</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="username"
              maxLength={12}
              placeholder="2~12자"
            />
          </label>
          <label className="field">
            <span>비밀번호</span>
            <input
              type="password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              placeholder="4자 이상"
            />
          </label>
          <button type="submit" className="btn btn--primary btn--block" disabled={busy}>
            {busy ? '잠시만요…' : mode === 'login' ? '입장하기' : '가입하고 입장하기'}
          </button>
        </form>
      </section>
    </div>
  );
}
