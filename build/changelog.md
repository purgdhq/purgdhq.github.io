# Changelog

All notable changes to purgd are listed here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

- AI models and Python packages that you moved are found too: `OLLAMA_MODELS`, `HF_HUB_CACHE`, `TORCH_HOME`, `MAMBA_ROOT_PREFIX`, `CONDA_PKGS_DIRS`, `CONDA_ENVS_PATH` and `CONDA_ENVS_DIRS`. In a moved folder, only what purgd knows is offered.
- Moved conda, mamba and PyTorch folders, and a moved Hugging Face upload cache, always need a look, as other files can be in them. From the conda settings, only folders named `pkgs` or `envs` count.
- conda packages in `/opt`, with the command that cleans them.
- Models of the GPT4All Flatpak.
- `purgd scan` tells when much of the used space is in no file it can see, and `purgd explain hidden` says where it is: folders that need root, deleted files that a program still has open, swap, snapshots, and space that is kept free for root. It only explains.
- `purgd rules` shows an example if you have no rules, and the README has two.
- Old installers and disk images in Downloads, such as `.deb`, `.rpm` and `.iso`, are listed one by one after 30 days. They always need a look first.
- A `.deb` doesn't wait 30 days if that version or a newer one is installed, or if a newer one is in Downloads too. `purgd explain` says which. To read the version, purgd runs the system's `dpkg-deb`, the only program it ever runs.
- AppImages in Downloads as well, but only if they aren't executable and no menu entry names them.
- Downloads from 1 MB that you may also have in Documents, Pictures or Videos, or twice in Downloads, such as `a.deb` and `a (1).deb`. They always need a look. `purgd explain` and `purgd clean` compare every byte first, and the other one always stays.

### Changed

- `purgd rules` answers at once if you have no rules, without a scan.
- A folder that a variable names is left out if it is inside a place that has to stay or needs a look.

### Fixed

- If purgd's history is damaged, the message says where the file is, and what you lose by starting a new one.
- Deleting a very deep folder from the Trash no longer fails with "Too many open files".
- A separate internal drive, such as `/data`, is no longer called an external drive.
- The System list only says "Run the command shown" if every item has one.
- Your own kernels with "rc" inside a word are no longer taken for test versions.
- `purgd explain` leaves out what your own rule doesn't say, instead of showing an empty line.
- Errors with a full stop in a path are no longer cut there, also in `--json` and in the history.
- Codes in file names or in what you type can't change the terminal in error messages and warnings.
- On zfs, the progress of a scan counts all datasets, not only one of each pool.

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
