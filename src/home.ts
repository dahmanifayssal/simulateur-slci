/* Page d'accueil : créer une partie (écran de salle) ou rejoindre avec son téléphone. */
import type { Scenario } from './types';
import { isLive } from './net/transport';
import { esc, lsGet, params } from './ui/util';

export function renderHome(app: HTMLElement, scenarios: Scenario[], onHost: (s: Scenario) => void, onJoin: (code: string, name: string) => void): void {
  const p = params();
  app.innerHTML = (isLive() ? '' : '<div class="banner">Mode démo : ouvrez l\'écran de salle et les « téléphones » dans des onglets du même navigateur. Pour de vrais téléphones, renseignez le serveur dans config.js.</div>')
    + '<div class="home"><h1>🔥 Simulateur SLCI</h1>'
    + '<p class="sub">Exercice de crise en équipe : l\'écran de salle déroule le scénario, chaque membre du service de lutte contre l\'incendie répond depuis son téléphone selon son rôle.</p>'
    + '<div class="home-grid">'
    + '<div class="panel"><h2>Écran de salle</h2><p>À ouvrir sur l\'ordinateur relié au projecteur. Vous animez la partie et les participants rejoignent avec le QR code.</p>'
    + '<label class="field"><span>Scénario</span><select id="hScen">' + scenarios.map((s, i) => '<option value="' + i + '">' + esc(s.titre) + '</option>').join('') + '</select></label>'
    + '<button class="btn big" id="hGo">Créer une partie</button></div>'
    + '<div class="panel"><h2>Rejoindre avec mon téléphone</h2><p>Entrez le code affiché sur l\'écran de salle.</p>'
    + '<label class="field"><span>Code de la partie</span><input id="jCode" class="code" maxlength="4" autocomplete="off" value="' + esc(p.get('join') || '') + '"></label>'
    + '<label class="field"><span>Votre prénom</span><input id="jName" maxlength="24" autocomplete="given-name" value="' + esc((lsGet<{ name?: string }>('slci-me') || {}).name || '') + '"></label>'
    + '<button class="btn big blue" id="jGo">Rejoindre</button></div>'
    + '</div></div>';
  const $ = <T extends HTMLElement>(sel: string): T => app.querySelector(sel) as T;
  $('#hGo').onclick = () => onHost(scenarios[+$<HTMLSelectElement>('#hScen').value]);
  $('#jGo').onclick = () => {
    const code = $<HTMLInputElement>('#jCode').value.trim().toUpperCase(), name = $<HTMLInputElement>('#jName').value.trim();
    if (code.length !== 4) return window.alert('Le code fait 4 caractères.');
    if (!name) return window.alert('Indiquez votre prénom.');
    onJoin(code, name);
  };
  if (p.get('join')) $('#jName').focus();
}
