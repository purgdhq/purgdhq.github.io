# Changelog

All notable changes to purgd are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [0.2.5] - 2026-12-30

One calm list of what takes space, to look, choose and clean, without scanning twice.

### Added

- **Everything that takes space:** folders and files that purgd doesn't know are in the list too, by their size, as **Unknown**. purgd never ticks them and never moves them on its own. Open the card, tick it, and it can go to the Trash. Private folders, app data, and main folders such as Documents stay locked.
- **Clean from the scan:** `purgd scan` is now a list. Space ticks, Enter explains and `c` cleans.
- **Look inside:** ▶ is before every folder that opens. → opens it, one at a time, so you can keep a part and clean the rest.
- **Sort:** the list starts with what is safe. `s` goes on to largest and oldest, always with the largest first among equal ones.
- **One folder:** `purgd scan .` or `purgd scan ~/dev` looks only there, and `purgd clean .` cleans only there.
- **What stays, and why:** `purgd explain` without an item shows all that isn't in the list: what is in use, the system, your programs and app data, small things and hidden space.
- **Short options:** `purgd clean -y` for `--yes`, and `-s` to scan first.

### Changed

- **Calmer screens:** at most three columns, and one line about the row that you are on. The question before a clean shows only what goes, and those rows get ✓ as they move. The Trash looks the same, `s` sorts it, and → shows what is in a folder.
- **No second scan:** `purgd clean` and `purgd explain` use your last scan for up to a day, and say how old it is. It only tells them where to look: every item is measured and checked again. New rules or a new version of purgd need a new scan.
- **`purgd explain npm` needs no scan,** as purgd knows where that is.
- **Items in use no longer count as Safe to clean,** in `--json` too. `purgd explain` lists them with the programs that use them.
- **Build output and single files in Downloads can be ticked in the list.** They are never ticked for you. Everything else that needs a look still has to be opened first.
- **Newer database:** after this version has run once, 0.2.0 can still scan on that computer, but no longer clean or restore.

### Removed

- `purgd scan --all`, as a scan always shows the whole list.
- `purgd clean --review`, as items that need a look are always in the list.

## [0.2.0] - 2026-12-29

A calmer terminal, old installers and copies in Downloads, and the space that no file accounts for.

### Added

- **Old installers:** `.deb`, `.rpm`, `.iso` and other installers in Downloads are listed after 30 days, and unused AppImages too. A `.deb` is listed at once if that version or a newer one is installed, or a newer one is next to it.
- **Copies:** downloads from 1 MB that you also have in Documents, Pictures or Videos, or twice in Downloads. Every byte is compared before one moves, and the other one always stays.
- **Hidden space:** `purgd explain hidden` shows where space goes that no file accounts for: folders that need root, deleted files that are still open, swap, snapshots, and space kept free for root.
- **Moved folders:** AI models and Python packages are found where `OLLAMA_MODELS`, `HF_HUB_CACHE`, `TORCH_HOME`, `MAMBA_ROOT_PREFIX` and the conda settings point.

Everything found in Downloads or in a moved folder needs a look first.

### Changed

- **A calmer terminal:** every screen changes in place, and each step stays with how it ended. Hints take one line, and appear only where there is a next step.
- **A clean keeps its list,** and shows for each item whether it moved, or why it didn't.
- **After `purgd trash`,** you see what you restored and what you deleted for good, by name and with a total for each.
- **Exit code of `purgd clean`:** 1 if something couldn't be moved, or if an item that you named stayed. Before, it was 0 as soon as one item moved.
- **The history has a new form.** After 0.2.0 has run once, 0.1 can still scan on that computer, but no longer clean or restore.

### Fixed

- A key that you press before a question is there no longer answers it.
- Ctrl+C always lets the current item finish, and says what moved. A second Ctrl+C ends purgd at once.
- `purgd clean` no longer says "All tidy." while items still need a look.
- Before you delete for good, you see the whole path of each item, however long it is.
- Commands that purgd suggests are quoted, so a path with spaces or special characters is safe to paste.
- Control codes in file names can't change what the terminal shows.
- Many smaller fixes, for emoji in names, very deep folders, zfs, symlinked Trash folders, damaged histories, and clearer messages.

## [0.1.1] - 2026-12-28

Calmer screens, a safer installer and more known locations.

### Added

- More known locations: Hugging Face datasets and uploads (also where `HF_HOME` points), GPT4All, PyTorch and mamba.
- Podman storage and old system logs now need a look, each with the command that removes them.

### Changed

- Questions and lists go away once you answer. Cancelling `purgd clean` leaves one line instead of the whole plan.
- `purgd trash delete` keeps the question and its warning in view, and the list scrolls. Saying no in `purgd trash` keeps what you ticked.
- Ctrl+C at a question or during a scan exits with code 130, so `purgd clean && …` ends there. `n` answers no.
- Narrow windows have a layout of their own, and buttons are never cut off.
- Clearer signs: `[✓]` for what is ticked in the Trash, `?` for questions.
- Results and errors all start at the left edge, and the title of the plan says how many items are ticked.
- `purgd history` has a larger chart, and names the largest items first.

### Fixed

- The terminal is as before after every signal, and is drawn again when the window changes its size.
- A stopped installer always stops its download too, and says why a download failed.
- Stopped by a signal as process 1 of a container, purgd ends with the usual code instead of a crash.
- Text that wraps lines up with its first line.

## [0.1.0] - 2026-12-27

The first release, for testers. purgd finds what takes space in your home folder, explains each item in plain words, and moves only what you choose to the Trash.

### Added

**Scanning**

- `purgd scan` sorts what it finds into Safe to clean, Needs a look and Kept, and shows the biggest items first.
- Each filesystem is read in parallel, without following symlinks, counting hardlinked files once and never crossing into external, network or virtual drives.
- Private folders such as `~/.ssh`, keyrings and browser profiles are sized, never listed.
- One exact size per item: what you would really free, with space shared through btrfs or XFS copies left out.
- A built-in catalog of over 140 known locations, from package caches to build output, each with a plain explanation.

**Explaining**

- `purgd explain <item>` says what an item is, what happens if it goes, whether it comes back, and whether a running program is using it.
- `-v` lists the biggest folders inside an item, with their ages.

**Cleaning**

- `purgd clean` shows the plan with every item and its size, and asks before anything moves.
- Every item is checked again at the moment it moves: same folder, inside your home, same drive, no symlink in its path, not protected, not in use.
- `purgd clean --yes` moves every Safe item without asking. It never takes items that need a look.
- `purgd clean --review <item>` adds an item that needs a look, once you have seen it.

**Trash and history**

- purgd uses the freedesktop Trash itself, so items appear in your file manager's Trash too.
- `purgd trash` lists what purgd moved, to restore or delete for good. Deleting always asks first, and works even on a full disk.
- `purgd history` shows every clean, restore and delete, with sizes.

**What other programs leave behind**

- Older Snap versions, unused Flatpak runtimes and old kernels on Debian and Ubuntu, each with its exact size and the command that removes it. purgd never runs these commands itself.
- The running kernel and the two newest are never offered, nor anything an app still uses.

**Your own rules**

- Protect folders or mark your own clutter in `~/.config/purgd/rules.toml`. `purgd rules` shows them and `purgd rules check` finds mistakes.
- Rules reach only inside your home folder, and can never make a private or protected place cleanable.

**Command line**

- Calm screens with one hint at the end, in colour in a terminal and as plain text when piped or with `NO_COLOR`.
- `--json` on every command, with exact bytes, for scripts.
- Layouts that fit narrow windows. The terminal is restored even if purgd is stopped.

**Install**

- Static builds for x86_64 and aarch64 Linux.
- A one-line installer that checks the download against its checksum and needs no sudo.

[0.2.5]: https://github.com/purgdhq/purgd/compare/v0.2.0...v0.2.5
[0.2.0]: https://github.com/purgdhq/purgd/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/purgdhq/purgd/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/purgdhq/purgd/releases/tag/v0.1.0
