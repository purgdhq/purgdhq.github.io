# Changelog

All notable changes to purgd are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

A calmer terminal, old installers and copies in Downloads, and the space that no file accounts for.

### Added

- **Old installers:** `.deb`, `.rpm`, `.iso` and other installers in Downloads are listed after 30 days. A `.deb` is listed at once if that version or a newer one is installed, or a newer one is next to it.
- **Unused AppImages** in Downloads, if they can't be started and no menu entry names them.
- **Copies:** downloads from 1 MB that you also have in Documents, Pictures or Videos, or twice in Downloads. Every byte is compared before one moves, and the other one always stays.
- **Hidden space:** `purgd scan` says when much of the used space is in no file it can see. `purgd explain hidden` shows where it is: folders that need root, deleted files that are still open, swap, snapshots, and space kept free for root.
- **Moved folders:** AI models and Python packages are found where `OLLAMA_MODELS`, `HF_HUB_CACHE`, `TORCH_HOME`, `MAMBA_ROOT_PREFIX` and the conda settings point. In them, purgd only offers what it knows.
- conda packages in `/opt`, with the command that cleans them, and models of the GPT4All Flatpak.
- `purgd rules` shows an example if you have no rules yet.

Everything found in Downloads needs a look first.

### Changed

- **A calmer terminal:** every screen changes in place, and each step stays with how it ended.
- **A clean keeps its list,** and shows for each item whether it moved, or why it didn't. Items move in the order of the list.
- **Exit code of `purgd clean`:** 1 if something couldn't be moved, or if an item that you named stayed. Items that a clean without names leaves out, such as those in use, are normal and give 0. Before, it was 0 as soon as one item moved.
- After you leave `purgd trash`, it says what you restored and what you deleted for good: the names, with one total for each. `purgd trash restore` names the items too.
- Hints take one line, and appear only where there is a next step. Errors name the command that helps in the same way.
- purgd says so if a download is open in a program or mounted as a disk, instead of knowing nothing about it.
- Moved conda, mamba and PyTorch folders always need a look, as other files can be in them.
- `purgd rules` answers at once if you have no rules, without a scan.
- The history is kept in a new form. After 0.2.0 has run once, 0.1 can still scan on that computer, but no longer clean or restore.

### Fixed

- A key that you press before a question is there no longer answers it.
- `purgd clean` no longer says "All tidy." while items still need a look.
- Without colours or without a terminal for keys, Ctrl+C lets the current item finish and says what moved, instead of ending purgd in the middle of a move. A second Ctrl+C ends it at once.
- Ctrl+C while purgd reads the Trash ends it, instead of opening the list.
- After Ctrl+C, `purgd clean --json` lists what wasn't tried in `left`.
- With `--json`, the error for a missing word says which one is missing.
- `purgd clean -q` says what to do about a mistake in your rules.
- Lists of names read "a, b, c and 2 more" everywhere.
- Names with emoji like ⭐ or ✅ no longer push a line out of its column.
- purgd no longer crashes if its errors can't be written.
- Ctrl+Z works while purgd waits for a key or shows its progress.
- Before `purgd trash delete` deletes for good, it shows the whole path of the item with the cursor, also if it is too long for the list.
- Items that were at the same path have their own names in the question before they are deleted.
- `purgd scan --json` lists its items by path. Before, their order could change from one scan to the next.
- Items of the same size are listed in the same order on every system.
- Deleting a very deep folder from the Trash no longer fails with "Too many open files".
- If the history is damaged, the message says where the file is and what you lose by starting a new one.
- The first clean works if `~/.local` or `~/.local/share` is a symlink and there is no Trash yet.
- Commands that purgd suggests are quoted, so a path with spaces or special characters is safe to paste.
- `purgd explain` no longer says that tools, extensions and models come back by themselves if you have to install them again.
- A rule with `families` is refused with a message, as it had no effect.
- A separate internal drive, such as `/data`, is no longer called external.
- The System list only says "Run the command shown" if every item has a command.
- Your own kernels with "rc" inside a word are no longer taken for test versions.
- `purgd explain` leaves out what your own rule doesn't say, instead of showing an empty line.
- Errors with a full stop in a path are shown whole, also in `--json` and in the history.
- Control codes in file names can't change the terminal in errors and warnings.
- On zfs, the progress of a scan counts all datasets.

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

[Unreleased]: https://github.com/purgdhq/purgd/compare/v0.1.1...HEAD
[0.1.1]: https://github.com/purgdhq/purgd/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/purgdhq/purgd/releases/tag/v0.1.0
