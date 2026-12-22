import { createRoot } from 'react-dom/client';
import '@fontsource-variable/figtree/index.css';
import '@fontsource-variable/familjen-grotesk/index.css';
import './styles.css';
import { App } from './app/App';

createRoot(document.getElementById('root')!).render(<App />);
