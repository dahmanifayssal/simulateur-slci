/* Point d'entrée : choisit la vue selon l'adresse.
 *   ?host=CODE        écran de salle (reprend la partie gardée dans ce navigateur)
 *   ?join=CODE&play=1 téléphone d'un participant déjà inscrit
 *   sinon             accueil
 */
import './styles/main.css';
import { SCENARIOS } from './scenarios';
import type { GameState } from './types';
import { renderHome } from './home';
import { startHost } from './host/host';
import { startPlayer } from './player/player';
import { unlock } from './audio/audio';
import { baseUrl, lsGet, params } from './ui/util';

const app = document.getElementById('app') as HTMLElement;
document.addEventListener('pointerdown', () => unlock());

function boot(): void {
  const p = params(), host = p.get('host'), join = p.get('join');
  if (host) {
    const saved = lsGet<GameState>('slci-host-' + host.toUpperCase());
    if (saved) return startHost(app, null, saved);
    history.replaceState(null, '', baseUrl());
  }
  if (join && p.get('play')) {
    const me = lsGet<{ name?: string }>('slci-me');
    if (me && me.name) return startPlayer(app, join.toUpperCase(), me.name);
  }
  renderHome(app, SCENARIOS, (s) => startHost(app, s, null), (code, name) => startPlayer(app, code, name));
}
boot();
