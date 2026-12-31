---
name: purgd
description: Free disk space on Linux with purgd. Use when the disk is full, or when somebody asks what takes space or what is safe to delete.
---

# Free disk space with purgd

1. Run `purgd scan`. It changes nothing, and its list is all you need: don't run `du` or `find` as well, and leave out `--json`, which is many times longer.
   - `[✓]` is safe: apps make it again by themselves.
   - `[!]` needs a look: only the user knows whether it can go.
   - `[?]` is unknown to purgd. Say so, and don't guess what it is.
   - `password` instead of a date is a system file, such as old logs. It goes for good, not to the Trash.
   - Without a sign it stays, or needs the command in its row, such as `purgd remove slack` or `purgd clean duplicates`.
2. Tell the user how much is safe, and the largest things that need a look, each with one question they can answer, such as "Do you still work on harbor?" `purgd explain <path>` says what happens if one goes.
3. After a yes, run `purgd clean --yes`. It moves only what is safe to the Trash.
4. For anything else, give the user the command to run in their own terminal: `purgd clean <path>`, or the one in its row. purgd asks them there.
5. The Trash still takes space. The user empties it with `purgd trash`. `purgd trash restore <name>` brings something back.

Never delete with `rm` what purgd doesn't clean, and never answer purgd's questions for the user.

No purgd yet? Ask first, then: `curl -fsSL https://raw.githubusercontent.com/purgdhq/purgd/main/install.sh | sh`
