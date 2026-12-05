import {
  fetchPresence,
  LANYARD_SOCKET,
  parsePresence,
  validDiscordId,
} from "./lanyard.ts";
import type {
  ConnectionState,
  Presence,
  PresenceSnapshot,
} from "../types/lanyard.ts";
export type SocketLike = Pick<
  WebSocket,
  | "readyState"
  | "send"
  | "close"
  | "onopen"
  | "onmessage"
  | "onclose"
  | "onerror"
>;
export type PresenceEnvironment = {
  now: () => number;
  online: () => boolean;
  visible: () => boolean;
  fetcher: (id: string, signal: AbortSignal) => Promise<Presence>;
  socket: () => SocketLike;
  later: (callback: () => void, delay: number) => ReturnType<typeof setTimeout>;
  cancel: (timer: ReturnType<typeof setTimeout>) => void;
  repeat: (
    callback: () => void,
    delay: number,
  ) => ReturnType<typeof setInterval>;
  cancelRepeat: (timer: ReturnType<typeof setInterval>) => void;
  observe: (callback: () => void) => () => void;
};
export function browserPresenceEnvironment(): PresenceEnvironment {
  return {
    now: () => Date.now(),
    online: () => navigator.onLine,
    visible: () => !document.hidden,
    fetcher: fetchPresence,
    socket: () => new WebSocket(LANYARD_SOCKET),
    later: (fn, ms) => setTimeout(fn, ms),
    cancel: (timer) => clearTimeout(timer),
    repeat: (fn, ms) => setInterval(fn, ms),
    cancelRepeat: (timer) => clearInterval(timer),
    observe: (callback) => {
      window.addEventListener("online", callback);
      window.addEventListener("offline", callback);
      document.addEventListener("visibilitychange", callback);
      return () => {
        window.removeEventListener("online", callback);
        window.removeEventListener("offline", callback);
        document.removeEventListener("visibilitychange", callback);
      };
    },
  };
}
export class LanyardClient {
  private listeners = new Set<() => void>();
  private snapshot: PresenceSnapshot;
  private environment: PresenceEnvironment | undefined;
  private running = false;
  private ws: SocketLike | null = null;
  private live = false;
  private attempts = 0;
  private heartbeat: ReturnType<typeof setInterval> | undefined;
  private handshake: ReturnType<typeof setTimeout> | undefined;
  private reconnect: ReturnType<typeof setTimeout> | undefined;
  private polling: ReturnType<typeof setTimeout> | undefined;
  private shutdown: ReturnType<typeof setTimeout> | undefined;
  private request: AbortController | undefined;
  private requestTimeout: ReturnType<typeof setTimeout> | undefined;
  private unobserve: (() => void) | undefined;
  private readonly userId: string;
  constructor(userId: string, environment?: PresenceEnvironment) {
    this.userId = userId;
    this.environment = environment;
    this.snapshot = {
      connection: validDiscordId(userId) ? "loading" : "unconfigured",
      data: null,
      updatedAt: null,
      stale: false,
    };
  }
  private get env() {
    return (this.environment ??= browserPresenceEnvironment());
  }
  getSnapshot = () => this.snapshot;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    if (this.shutdown !== undefined) {
      this.env.cancel(this.shutdown);
      this.shutdown = undefined;
    }
    if (!this.running && validDiscordId(this.userId)) {
      this.running = true;
      this.unobserve = this.env.observe(this.syncLifecycle);
      this.syncLifecycle();
    }
    return () => {
      this.listeners.delete(listener);
      // Reuse the same session when React Strict Mode immediately resubscribes.
      if (!this.listeners.size && this.running)
        this.shutdown = this.env.later(() => {
          this.shutdown = undefined;
          if (!this.listeners.size) this.stop();
        }, 0);
    };
  };
  private emit(update: Partial<PresenceSnapshot>) {
    this.snapshot = { ...this.snapshot, ...update };
    for (const listener of this.listeners) listener();
  }
  private available() {
    return this.running && this.env.online() && this.env.visible();
  }
  private staleState(connection: ConnectionState) {
    const expired =
      this.snapshot.updatedAt !== null &&
      this.env.now() - this.snapshot.updatedAt > 5 * 60 * 1000;
    this.emit({
      connection,
      stale: this.snapshot.data !== null,
      ...(expired ? { data: null, updatedAt: null, stale: false } : {}),
    });
  }
  private clearSocket() {
    if (this.heartbeat !== undefined) this.env.cancelRepeat(this.heartbeat);
    if (this.handshake !== undefined) this.env.cancel(this.handshake);
    this.heartbeat = undefined;
    this.handshake = undefined;
    this.live = false;
    const socket = this.ws;
    this.ws = null;
    if (socket) {
      socket.onopen = null;
      socket.onmessage = null;
      socket.onclose = null;
      socket.onerror = null;
      try {
        socket.close();
      } catch {
        /* Already closed. */
      }
    }
  }
  private clearRequest() {
    const request = this.request;
    this.request = undefined;
    request?.abort();
    if (this.requestTimeout !== undefined) this.env.cancel(this.requestTimeout);
    this.requestTimeout = undefined;
  }
  private clearWork() {
    this.clearSocket();
    this.clearRequest();
    if (this.reconnect !== undefined) this.env.cancel(this.reconnect);
    if (this.polling !== undefined) this.env.cancel(this.polling);
    this.reconnect = undefined;
    this.polling = undefined;
  }
  private syncLifecycle = () => {
    if (!this.running) return;
    if (!this.env.online() || !this.env.visible()) {
      this.clearWork();
      this.staleState(this.env.online() ? "hidden" : "network-offline");
      return;
    }
    if (this.ws || this.request) return;
    if (this.reconnect !== undefined) this.env.cancel(this.reconnect);
    if (this.polling !== undefined) this.env.cancel(this.polling);
    this.reconnect = undefined;
    this.polling = undefined;
    this.staleState(this.snapshot.data ? "reconnecting" : "loading");
    this.openSocket();
    void this.poll();
  };
  private accept(data: Presence, source: "socket" | "rest") {
    if (!this.available()) return;
    if (source === "socket") {
      this.live = true;
      this.attempts = 0;
      if (this.handshake !== undefined) this.env.cancel(this.handshake);
      if (this.reconnect !== undefined) this.env.cancel(this.reconnect);
      if (this.polling !== undefined) this.env.cancel(this.polling);
      this.handshake = undefined;
      this.reconnect = undefined;
      this.polling = undefined;
      this.clearRequest();
    }
    this.emit({
      connection: source === "socket" ? "live" : "polling",
      data,
      updatedAt: this.env.now(),
      stale: false,
    });
  }
  private send(socket: SocketLike, payload: object) {
    if (this.ws !== socket || socket.readyState !== 1) return false;
    try {
      socket.send(JSON.stringify(payload));
      return true;
    } catch {
      this.socketFailed(socket);
      return false;
    }
  }
  private openSocket() {
    if (!this.available() || this.ws) return;
    let socket: SocketLike;
    try {
      socket = this.env.socket();
    } catch {
      this.scheduleReconnect();
      return;
    }
    this.ws = socket;
    this.handshake = this.env.later(() => this.socketFailed(socket), 10000);
    socket.onmessage = (event) => {
      if (this.ws !== socket || !this.available()) return;
      try {
        if (typeof event.data !== "string" || event.data.length > 1000000)
          throw new Error("Invalid message");
        const message = JSON.parse(event.data) as {
          op?: unknown;
          t?: unknown;
          d?: unknown;
        };
        if (!message || typeof message !== "object")
          throw new Error("Invalid message");
        if (message.op === 1) {
          const interval = (
            message.d as { heartbeat_interval?: unknown } | null
          )?.heartbeat_interval;
          if (
            typeof interval !== "number" ||
            !Number.isFinite(interval) ||
            interval < 1000 ||
            interval > 120000
          )
            throw new Error("Invalid heartbeat");
          if (this.heartbeat !== undefined)
            this.env.cancelRepeat(this.heartbeat);
          if (
            !this.send(socket, { op: 2, d: { subscribe_to_id: this.userId } })
          )
            return;
          this.heartbeat = this.env.repeat(
            () => this.send(socket, { op: 3 }),
            interval,
          );
        } else if (
          message.op === 0 &&
          (message.t === "INIT_STATE" || message.t === "PRESENCE_UPDATE")
        ) {
          const presence = parsePresence(message.d, this.userId);
          if (!presence) throw new Error("Invalid presence");
          this.accept(presence, "socket");
        }
      } catch {
        this.socketFailed(socket);
      }
    };
    socket.onclose = () => this.socketFailed(socket);
    socket.onerror = () => this.socketFailed(socket);
  }
  private socketFailed(socket: SocketLike) {
    if (this.ws !== socket) return;
    this.clearSocket();
    if (!this.available()) return;
    this.staleState("reconnecting");
    this.scheduleReconnect();
    void this.poll();
  }
  private scheduleReconnect() {
    if (!this.available() || this.reconnect !== undefined) return;
    const delay = Math.min(30000, 1000 * 2 ** Math.min(this.attempts++, 5));
    this.reconnect = this.env.later(() => {
      this.reconnect = undefined;
      this.openSocket();
    }, delay);
  }
  private schedulePoll() {
    if (!this.available() || this.live || this.polling !== undefined) return;
    this.polling = this.env.later(() => {
      this.polling = undefined;
      void this.poll();
    }, 45000);
  }
  private async poll() {
    if (!this.available() || this.live || this.request) return;
    if (this.polling !== undefined) this.env.cancel(this.polling);
    this.polling = undefined;
    const controller = new AbortController();
    this.request = controller;
    this.requestTimeout = this.env.later(() => controller.abort(), 8000);
    try {
      const data = await this.env.fetcher(this.userId, controller.signal);
      if (
        this.request === controller &&
        this.available() &&
        !this.live &&
        !controller.signal.aborted
      )
        this.accept(data, "rest");
    } catch {
      if (this.request === controller && this.available() && !this.live)
        this.staleState("unavailable");
    } finally {
      if (this.request === controller) {
        this.request = undefined;
        if (this.requestTimeout !== undefined)
          this.env.cancel(this.requestTimeout);
        this.requestTimeout = undefined;
        this.schedulePoll();
      }
    }
  }
  private stop() {
    this.running = false;
    this.clearWork();
    this.unobserve?.();
    this.unobserve = undefined;
    this.staleState("hidden");
  }
}
const clients = new Map<string, LanyardClient>();
export function getLanyardClient(userId: string) {
  let client = clients.get(userId);
  if (!client) {
    client = new LanyardClient(userId);
    clients.set(userId, client);
  }
  return client;
}
