# Writers' Wing protocol (v1)

How the studios (Ella's, Landon's) and Travis's BRL app play writing games with each other.
There is no server: every move is a small JSON file in the player's own Google Drive, shared
(read-only) with the other players. Each app lists the game files it can see and merges them.

## Google setup
- Same Google OAuth client as the studios (project "Ellas Studio", client ID in `config.js`).
  A new app needs its web origin added under Clients → Authorised JavaScript origins.
- Scopes: `https://www.googleapis.com/auth/drive.file` (write your own files) **and**
  `https://www.googleapis.com/auth/drive.readonly` (read files others shared with you).
- Your own identity: `GET /drive/v3/about?fields=user(emailAddress,displayName)`.

## Files
- One file per player per game, created by that player, `mimeType: application/json`.
- Name: `Writers Wing · <gameId> · <playerEmail>.json` (name is cosmetic; use properties to find them).
- Public file properties (Drive `properties`, not `appProperties`, so every app can query them):
  `writersWing = "1"`, `wwGame = <gameId>`, `wwPlayer = <playerEmail lowercased>`.
- Find all game files you can see:
  `GET /drive/v3/files?q=properties has { key='writersWing' and value='1' } and trashed=false&fields=files(id,modifiedTime,owners(emailAddress))&pageSize=200`
  then `GET /drive/v3/files/<id>?alt=media` for each changed one (compare modifiedTime).
- After creating your file, give each other player `reader` permission
  (`POST /drive/v3/files/<id>/permissions?sendNotificationEmail=false`, `{type:"user",role:"reader",emailAddress}`).
- Update your own file with `PATCH /upload/drive/v3/files/<id>?uploadType=media`.
- Trust rule: only accept a player file whose Drive owner email equals its `player.email`.

## File contents
```json
{
  "type": "writers-wing", "v": 1,
  "game": {
    "id": "g_lq3x9a", "kind": "logline-swap",
    "title": "December swap",
    "host": "dad@example.com",
    "players": [{"email": "dad@example.com", "name": "Dad"}, {"email": "ella@example.com", "name": "Ella"}],
    "rounds": "full",
    "created": "2026-12-19T01:40:00Z"
  },
  "player": {"email": "ella@example.com", "name": "Ella"},
  "logline": {"text": "A girl finds a door in the library that only opens at midnight.", "at": "…"},
  "stories": {
    "dad@example.com": {"title": "…", "html": "<p>…</p>", "words": 812, "done": true, "at": "…"}
  },
  "updated": "…"
}
```
- `game` is copied from the host's file when a player joins; the host's copy wins if they differ.
- `stories` is keyed by the email of the player **whose logline** the story was written from.
- `html` uses only `<p>`, `<b>`, `<i>`, `<u>`, `<br>`, and `<p class="brk">⁂</p>` for scene breaks.

## Logline swap rules
- Players in `game.players` order, index 0…n-1. `rounds` is `"one"` (R = 1) or `"full"` (R = n).
- Round r (1…R): player i writes from the logline of player (i + r) mod n.
  With two players and `full`: round 1 you write from the other person's logline, round 2 from your own.
- A player may start round r+1 once their round-r story is `done`.
- Hide other players' loglines until you have submitted yours; hide others' stories for a logline
  until you have finished yours for that same logline. When every story is done, show all of them
  side by side, grouped by logline.

## Joining
A game appears for an invited player as soon as the host's file is shared with them. Their app
shows "Join"; joining creates their own file (with the host's `game`), shares it with the others,
and the next poll on every device picks it up. Poll when the Wing opens and every 60 s while open.
