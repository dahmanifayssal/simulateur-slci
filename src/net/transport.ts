/* Transport temps réel entre l'écran de salle et les téléphones.
 * Un canal par partie (« slci-CODE »). L'écran de salle diffuse l'état, les téléphones envoient leurs actions.
 * - Supabase Realtime (broadcast) si config.js renseigne un serveur ;
 * - sinon BroadcastChannel : mode démo, onglets d'un même navigateur.
 * Une autre implémentation (relais sur site, étape 2) n'aura qu'à respecter l'interface Transport.
 */
import type { NetMsg } from '../types';

export interface Transport { send(m: NetMsg): void }
export type OnMsg = (m: NetMsg) => void;

export interface RuntimeConfig { supabaseUrl?: string; supabaseAnonKey?: string }
declare global { interface Window { SLCI_CONFIG?: RuntimeConfig } }

export function config(): RuntimeConfig { return window.SLCI_CONFIG || {}; }
export function isLive(): boolean { const c = config(); return !!(c.supabaseUrl && c.supabaseAnonKey); }

function demoTransport(name: string, onMsg: OnMsg, onStatus?: (ok: boolean) => void): Transport {
  const bc = new BroadcastChannel(name);
  bc.onmessage = (e) => onMsg(e.data as NetMsg);
  setTimeout(() => onStatus && onStatus(true), 0);
  return { send: (m) => bc.postMessage(m) };
}

function supabaseTransport(name: string, onMsg: OnMsg, onStatus?: (ok: boolean) => void): Transport {
  const queue: NetMsg[] = [];
  let ready = false;
  let send: ((m: NetMsg) => void) | null = null;
  // chargé seulement en mode serveur : le mode démo n'embarque pas la bibliothèque
  import('@supabase/supabase-js').then(({ createClient }) => {
    const c = config();
    const client = createClient(c.supabaseUrl as string, c.supabaseAnonKey as string);
    const ch = client.channel(name, { config: { broadcast: { self: false, ack: false } } });
    send = (m) => { ch.send({ type: 'broadcast', event: 'm', payload: m }); };
    ch.on('broadcast', { event: 'm' }, (p) => onMsg(p.payload as NetMsg));
    ch.subscribe((st) => {
      ready = st === 'SUBSCRIBED';
      onStatus && onStatus(ready);
      if (ready) queue.splice(0).forEach((m) => send!(m));
    });
  }).catch(() => onStatus && onStatus(false));
  return {
    send: (m) => {
      if (ready && send) send(m);
      else { queue.push(m); if (queue.length > 20) queue.shift(); }
    }
  };
}

export function connect(code: string, onMsg: OnMsg, onStatus?: (ok: boolean) => void): Transport {
  const name = 'slci-' + code.toUpperCase();
  return isLive() ? supabaseTransport(name, onMsg, onStatus) : demoTransport(name, onMsg, onStatus);
}
