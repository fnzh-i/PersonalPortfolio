import test from "node:test";
import assert from "node:assert/strict";
import {
  LanyardClient,
  type PresenceEnvironment,
  type SocketLike,
} from "../src/app/services/lanyardClient.ts";
import { parsePresence } from "../src/app/services/lanyard.ts";
import { rawPresence, TEST_ID } from "./fixtures/lanyard.ts";
import type { Presence } from "../src/app/types/lanyard.ts";

class FakeSocket {
  readyState = 0;
  sent: { op: number; d?: { subscribe_to_id: string } }[] = [];
  closed = 0;
  onopen: WebSocket["onopen"] = null;
  onmessage: WebSocket["onmessage"] = null;
  onclose: WebSocket["onclose"] = null;
  onerror: WebSocket["onerror"] = null;
  send(value: string) {
    this.sent.push(JSON.parse(value));
  }
  close() {
    this.readyState = 3;
    this.closed++;
  }
  hello(interval = 1000) {
    this.readyState = 1;
    this.message({ op: 1, d: { heartbeat_interval: interval } });
  }
  message(value: unknown) {
    this.onmessage?.call(
      this as unknown as WebSocket,
      { data: JSON.stringify(value) } as MessageEvent,
    );
  }
  disconnect() {
    this.readyState = 3;
    this.onclose?.call(this as unknown as WebSocket, {} as CloseEvent);
  }
}
function rig() {
  let time = 100000,
    serial = 0,
    online = true,
    visible = true;
  const tasks = new Map<
    number,
    { at: number; fn: () => void; repeat?: number }
  >();
  const sockets: FakeSocket[] = [];
  let lifecycle: (() => void) | undefined;
  let calls = 0;
  let fetcher: PresenceEnvironment["fetcher"] = async () =>
    parsePresence(rawPresence("online", time), TEST_ID)!;
  const env: PresenceEnvironment = {
    now: () => time,
    online: () => online,
    visible: () => visible,
    fetcher: (id, signal) => {
      calls++;
      return fetcher(id, signal);
    },
    socket: () => {
      const socket = new FakeSocket();
      sockets.push(socket);
      return socket as SocketLike;
    },
    later: (fn, delay) => {
      const id = ++serial;
      tasks.set(id, { at: time + delay, fn });
      return id as unknown as ReturnType<typeof setTimeout>;
    },
    cancel: (id) => {
      tasks.delete(id as unknown as number);
    },
    repeat: (fn, delay) => {
      const id = ++serial;
      tasks.set(id, { at: time + delay, fn, repeat: delay });
      return id as unknown as ReturnType<typeof setInterval>;
    },
    cancelRepeat: (id) => {
      tasks.delete(id as unknown as number);
    },
    observe: (listener) => {
      lifecycle = listener;
      return () => {
        lifecycle = undefined;
      };
    },
  };
  const advance = (ms: number) => {
    const end = time + ms;
    let guard = 0;
    while (true) {
      const next = [...tasks]
        .filter(([, task]) => task.at <= end)
        .sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      if (++guard > 1000) throw new Error("Timer loop");
      const [id, task] = next;
      time = task.at;
      if (task.repeat) tasks.set(id, { ...task, at: time + task.repeat });
      else tasks.delete(id);
      task.fn();
    }
    time = end;
  };
  return {
    env,
    sockets,
    tasks,
    advance,
    calls: () => calls,
    setFetcher: (value: typeof fetcher) => {
      fetcher = value;
    },
    online: (value: boolean) => {
      online = value;
      lifecycle?.();
    },
    visible: (value: boolean) => {
      visible = value;
      lifecycle?.();
    },
    observed: () => Boolean(lifecycle),
  };
}
const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
};

test("single-account initialize, heartbeat, updates, Strict Mode reuse, and complete cleanup", async () => {
  const r = rig();
  const client = new LanyardClient(TEST_ID, r.env);
  const stop1 = client.subscribe(() => {});
  stop1();
  const stop2 = client.subscribe(() => {});
  assert.equal(r.sockets.length, 1);
  const socket = r.sockets[0];
  socket.hello();
  assert.deepEqual(socket.sent[0], { op: 2, d: { subscribe_to_id: TEST_ID } });
  socket.message({ op: 0, t: "INIT_STATE", d: rawPresence() });
  await flush();
  assert.equal(client.getSnapshot().connection, "live");
  r.advance(1000);
  assert.equal(socket.sent.at(-1)?.op, 3);
  socket.message({ op: 0, t: "PRESENCE_UPDATE", d: rawPresence("offline") });
  assert.equal(client.getSnapshot().data?.status, "offline");
  assert.equal(client.getSnapshot().connection, "live");
  stop2();
  r.advance(0);
  assert.equal(socket.closed, 1);
  assert.equal(r.tasks.size, 0);
  assert.equal(r.observed(), false);
});
test("REST fallback refreshes after disconnect and preserves stale data honestly on failure", async () => {
  const r = rig();
  const client = new LanyardClient(TEST_ID, r.env);
  const stop = client.subscribe(() => {});
  r.sockets[0].hello();
  r.sockets[0].message({ op: 0, t: "INIT_STATE", d: rawPresence() });
  await flush();
  r.sockets[0].disconnect();
  assert.equal(client.getSnapshot().stale, true);
  await flush();
  assert.equal(client.getSnapshot().connection, "polling");
  assert.equal(client.getSnapshot().stale, false);
  r.setFetcher(async () => {
    throw new Error("fixture rate limit");
  });
  r.advance(1000);
  r.sockets[1].disconnect();
  await flush();
  assert.equal(client.getSnapshot().connection, "unavailable");
  assert.equal(client.getSnapshot().stale, true);
  stop();
  r.advance(0);
  assert.equal(r.tasks.size, 0);
});
test("offline/hidden abort requests and suspend timers; recovery starts one session", async () => {
  const r = rig();
  let signal: AbortSignal | undefined;
  r.setFetcher((_id, requestSignal) => {
    signal = requestSignal;
    return new Promise<Presence>(() => {});
  });
  const client = new LanyardClient(TEST_ID, r.env);
  const stop = client.subscribe(() => {});
  r.online(false);
  assert.equal(signal?.aborted, true);
  assert.equal(client.getSnapshot().connection, "network-offline");
  assert.equal(r.tasks.size, 0);
  r.setFetcher(async () => parsePresence(rawPresence(), TEST_ID)!);
  r.online(true);
  await flush();
  assert.equal(r.sockets.length, 2);
  assert.equal(client.getSnapshot().connection, "polling");
  r.visible(false);
  assert.equal(client.getSnapshot().connection, "hidden");
  assert.equal(r.tasks.size, 0);
  const calls = r.calls();
  r.advance(600000);
  assert.equal(r.calls(), calls);
  r.visible(true);
  await flush();
  assert.equal(r.sockets.length, 3);
  assert.equal(client.getSnapshot().stale, false);
  stop();
  r.advance(0);
});
test("a late REST response never overwrites newer WebSocket data", async () => {
  const r = rig();
  let resolve: ((value: Presence) => void) | undefined;
  r.setFetcher(
    () =>
      new Promise<Presence>((done) => {
        resolve = done;
      }),
  );
  const client = new LanyardClient(TEST_ID, r.env);
  const stop = client.subscribe(() => {});
  r.sockets[0].hello();
  r.sockets[0].message({ op: 0, t: "INIT_STATE", d: rawPresence("dnd") });
  resolve!(parsePresence(rawPresence("online"), TEST_ID)!);
  await flush();
  assert.equal(client.getSnapshot().data?.status, "dnd");
  assert.equal(client.getSnapshot().connection, "live");
  stop();
  r.advance(0);
});
test("reconnection uses bounded exponential delays and rejects another account", async () => {
  const r = rig();
  const client = new LanyardClient(TEST_ID, r.env);
  const stop = client.subscribe(() => {});
  await flush();
  for (const delay of [1000, 2000, 4000, 8000, 16000, 30000, 30000]) {
    const count = r.sockets.length;
    r.sockets.at(-1)!.disconnect();
    await flush();
    r.advance(delay - 1);
    assert.equal(r.sockets.length, count);
    r.advance(1);
    assert.equal(r.sockets.length, count + 1);
  }
  const wrong = rawPresence();
  wrong.discord_user.id = "123456789012345678";
  r.sockets.at(-1)!.hello();
  r.sockets.at(-1)!.message({ op: 0, t: "INIT_STATE", d: wrong });
  await flush();
  assert.notEqual(client.getSnapshot().connection, "live");
  stop();
  r.advance(0);
  assert.equal(r.tasks.size, 0);
});
test("missing configuration does not create a socket, fetch, or lifecycle listeners", () => {
  const r = rig();
  const client = new LanyardClient("", r.env);
  const stop = client.subscribe(() => {});
  assert.equal(client.getSnapshot().connection, "unconfigured");
  assert.equal(r.calls(), 0);
  assert.equal(r.sockets.length, 0);
  assert.equal(r.observed(), false);
  stop();
});

test("request timeouts abort cleanly without overlapping fallback requests", async () => {
  const r = rig();
  let pending = 0,
    peak = 0;
  r.setFetcher(
    (_id, signal) =>
      new Promise<Presence>((_resolve, reject) => {
        pending++;
        peak = Math.max(peak, pending);
        signal.addEventListener(
          "abort",
          () => {
            pending--;
            reject(new Error("fixture timeout"));
          },
          { once: true },
        );
      }),
  );
  const client = new LanyardClient(TEST_ID, r.env);
  const stop = client.subscribe(() => {});
  r.advance(8000);
  await flush();
  assert.equal(client.getSnapshot().connection, "unavailable");
  assert.equal(pending, 0);
  r.advance(2000);
  await flush();
  assert.equal(peak, 1);
  assert.equal(r.calls(), 2);
  stop();
  r.advance(0);
  await flush();
  assert.equal(pending, 0);
  assert.equal(r.tasks.size, 0);
});
test("failed initialization send never leaves an orphan heartbeat", async () => {
  const r = rig();
  const client = new LanyardClient(TEST_ID, r.env);
  const stop = client.subscribe(() => {});
  r.sockets[0].send = () => {
    throw new Error("fixture send failure");
  };
  r.sockets[0].hello();
  await flush();
  assert.equal(
    [...r.tasks.values()].some((task) => Boolean(task.repeat)),
    false,
  );
  stop();
  r.advance(0);
  assert.equal(r.tasks.size, 0);
});
