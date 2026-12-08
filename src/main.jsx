import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import LearnPage from './learn/LearnPage.jsx';
import HowToPlay from './learn/HowToPlay.jsx';
import './styles.css';

// Tiny hash router: `#/learn` and `#/learn/<topic>?step=N` open the Learn pages, `#/how` the guide, anything else is the game.
function parseHash(hash) {
  const m = /^#\/learn(?:\/([\w-]*))?(?:\?(.*))?$/.exec(hash);
  return m ? { topic: m[1] ?? '', params: new URLSearchParams(m[2] ?? '') } : null;
}

function Root() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  if (hash === '#/how') return <HowToPlay />;
  const learn = parseHash(hash);
  return learn ? <LearnPage key={learn.topic} topic={learn.topic} params={learn.params} /> : <App />;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
