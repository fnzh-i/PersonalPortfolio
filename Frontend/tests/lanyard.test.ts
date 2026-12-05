import test from "node:test";
import assert from "node:assert/strict";
import {
  activityArtwork,
  elapsedActivity,
  formatDuration,
  parsePresence,
  playbackProgress,
  publicActivityText,
  selectActivities,
  trustedArtwork,
} from "../src/app/services/lanyard.ts";
import { rawPresence, settings, TEST_ID } from "./fixtures/lanyard.ts";

test("validates account identity, statuses, optional fields, and offline separately from errors", () => {
  for (const status of ["online", "idle", "dnd", "offline"]) {
    const parsed = parsePresence(rawPresence(status), TEST_ID)!;
    assert.equal(parsed.status, status);
    if (status === "offline") {
      assert.deepEqual(parsed.activities, []);
      assert.equal(parsed.spotify, null);
      assert.deepEqual(parsed.devices, []);
    }
  }
  assert.equal(parsePresence(null, TEST_ID), null);
  assert.equal(parsePresence(rawPresence(), "123456789012345678"), null);
  assert.equal(
    parsePresence({ ...rawPresence(), discord_status: "<script>" }, TEST_ID),
    null,
  );
  const parsed = parsePresence(
    {
      ...rawPresence(),
      activities: [null, { name: "Minimal App", type: 0 }],
      spotify: null,
    },
    TEST_ID,
  )!;
  assert.equal(parsed.activities.length, 1);
  assert.equal(parsed.activities[0].artwork, undefined);
  assert.equal(parsed.spotify, null);
});
test("resolves only supported trusted artwork and emoji formats", () => {
  assert.equal(
    activityArtwork("383226320970055681", "565945077491433494"),
    "https://cdn.discordapp.com/app-assets/383226320970055681/565945077491433494.png",
  );
  assert.equal(
    activityArtwork(undefined, "spotify:abcdef"),
    "https://i.scdn.co/image/abcdef",
  );
  assert.equal(
    activityArtwork(undefined, "mp:external/hash/https/example.com/image.png"),
    "https://media.discordapp.net/external/hash/https/example.com/image.png",
  );
  for (const value of [
    "javascript:alert(1)",
    "http://cdn.discordapp.com/image.png",
    "https://evil.example/image.png",
    "https://cdn.discordapp.com.evil.example/a",
    "https://user:password@cdn.discordapp.com/a",
  ])
    assert.equal(trustedArtwork(value), undefined);
  assert.equal(activityArtwork("bad-id", "123"), undefined);
  assert.equal(activityArtwork(TEST_ID, "mp:external/../secret"), undefined);
  const raw = rawPresence();
  raw.activities[0].emoji = {
    name: "custom",
    id: TEST_ID,
    animated: true,
  } as unknown as { name: string };
  assert.equal(
    parsePresence(raw, TEST_ID)?.activities[0].emoji?.url,
    `https://cdn.discordapp.com/emojis/${TEST_ID}.gif`,
  );
});
test("privacy controls suppress details, state, filenames, selected apps, and secret-like text", () => {
  const presence = parsePresence(rawPresence(), TEST_ID)!;
  const visible = selectActivities(presence, settings);
  assert.equal(visible.length, 2);
  assert.equal(visible[0].name, "Visual Studio Code");
  assert.equal(visible[0].state, "Workspace: Public demo fixture");
  assert.equal(
    selectActivities(presence, { ...settings, showApplication: false }).length,
    0,
  );
  const hidden = selectActivities(presence, {
    ...settings,
    showActivityDetails: false,
    showWorkspace: false,
  });
  assert.equal(hidden[0].details, undefined);
  assert.equal(hidden[0].state, undefined);
  assert.equal(
    selectActivities(presence, {
      ...settings,
      excludedApplications: ["visual studio code"],
    }).length,
    1,
  );
  assert.equal(
    publicActivityText("Editing private.tsx", {
      ...settings,
      hideFilenames: true,
    }),
    undefined,
  );
  assert.equal(publicActivityText("confidential project", settings), undefined);
  assert.equal(
    publicActivityText("token=not-a-real-secret", settings),
    undefined,
  );
});
test("activity and Spotify timestamps are accurate, bounded, and handle missing/future/ended values", () => {
  assert.equal(formatDuration(3661000), "01:01:01");
  assert.equal(formatDuration(-100), "00:00:00");
  assert.equal(elapsedActivity(undefined, 1000), null);
  assert.equal(elapsedActivity(2000, 1000), null);
  assert.equal(elapsedActivity(500, 1000), 500);
  const song = {
    song: "fixture",
    artist: "fixture",
    album: "",
    start: 1000,
    end: 4000,
  };
  assert.deepEqual(playbackProgress(song, 2500), {
    elapsed: 1500,
    duration: 3000,
    ended: false,
  });
  assert.deepEqual(playbackProgress(song, 5000), {
    elapsed: 3000,
    duration: 3000,
    ended: true,
  });
  assert.equal(playbackProgress({ ...song, end: 1000 }, 3000), null);
  assert.equal(playbackProgress(song, 500), null);
});
