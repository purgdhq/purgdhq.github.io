# Changelog

What changed in each version of purgd, the newest first.

## [0.3.3] - 2027-01-01

Calmer scans, faster news.

### Changed

- A scan uses a quarter of the computer's cores, so that other programs stay fast.
- purgd asks for its newest version with each command, not once a day. It only says something if there is a new one.

## [0.3.2] - 2027-01-01

The list stays open.

### Changed

- **The list stays open** after you clean, restore or delete something, until you leave or it is empty. That counts for `purgd scan`, `purgd clean`, `purgd clean duplicates` and `purgd trash`.
- What could not go stays in the list. Enter on it says why.
- One line sums up what you did when you leave.

### Fixed

- A key that needs a tick says so if nothing is ticked.

## [0.3.1] - 2026-12-31

Caches that purgd missed. Thank you for the feedback.

### Fixed

- **Build output is found after its project moved or is gone.** Before, it was listed as Unknown.
- **A whole project is never offered as a Python environment,** also after `python -m venv .` in it.
- **Build output is checked again right before it moves,** like everything else.
- The commands that purgd suggests work when a project has two build folders.

### Added

- **Build output of CMake and Meson,** and folders that are marked as a cache.
- **Playwright's browsers** inside a project.
- The question names git projects inside build output, as they would go too.

## [0.3.0] - 2026-12-31

Remove apps, clean system files, find duplicates.

### Added

- **Remove apps** with `purgd remove slack`, and see what else belongs to them. For apt, dnf, pacman, Flatpak, Snap, AppImages and apps from install scripts.
- **Clean system files:** old kernels, old logs, crash reports, downloaded packages, old snap versions and unused Flatpak runtimes. They go for good, after your password.
- **Kept by your apps** shows how much each app keeps, and how to remove it.
- **Find what removed apps left** with `purgd remove`.
- **Find duplicates** with `purgd clean duplicates`. You choose which go, and one always stays.
- **Update** with `purgd update`. purgd tells you when there is a new version.
- **Old versions** of tools such as Node.js, Rust and Python, of Codex, and of VS Code extensions.
- **70 more known places,** and the cache of each Flatpak app.
- **A skill for coding agents,** so that they clean only what is safe.

### Changed

- **The same keys in every list:** Space ticks, → opens, ← closes and Enter explains.
- `purgd clean` shows your last scan at once.
- `purgd explain` needs an item, such as `purgd explain npm-cache`. Its page about hidden space is gone.

## [0.2.6] - 2026-12-30

A safety fix. Please update if you have 0.2.5 or older.

### Fixed

- **13 places that were Safe now need a look,** as they can hold something of yours. For example, the JetBrains cache has older versions of your files, and some apps keep chats in their logs.

## [0.2.5] - 2026-12-30

One list to look, choose and clean.

### Added

- **Everything that takes space is in the list,** also what purgd doesn't know.
- **Clean right from the scan,** or open a folder to keep a part.
- **Sort** by safest, largest or oldest.
- **Look at one folder** with `purgd scan .`

### Changed

- `purgd clean` uses your last scan, so you don't wait twice.
- `purgd scan --all` and `purgd clean --review` are gone. The list shows everything.
- After this version, 0.2.0 can't clean or restore on that computer any more.

## [0.2.0] - 2026-12-29

A calmer terminal, and a tidier Downloads folder.

### Added

- **Old installers and copies** in Downloads.
- **Hidden space** that no file accounts for, such as snapshots.

### Changed

- Screens change in place, and nothing jumps.
- After a clean, each item says whether it moved, or why not.

### Fixed

- A key pressed too early no longer answers a question.
- You see the whole path before you delete something for good.

## [0.1.1] - 2026-12-28

Calmer screens, a safer installer, and more known places.

### Fixed

- The terminal is always left as it was, also when purgd is stopped.

## [0.1.0] - 2026-12-27

The first release.

### Added

- **Scan** shows what takes space, and **explain** says what it is.
- **Clean** asks first and moves it to the Trash, and **trash** brings it back.
- **Your own rules** protect a folder, or mark it as safe.

[0.3.3]: https://github.com/purgdhq/purgd/compare/v0.3.2...v0.3.3
[0.3.2]: https://github.com/purgdhq/purgd/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/purgdhq/purgd/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/purgdhq/purgd/compare/v0.2.6...v0.3.0
[0.2.6]: https://github.com/purgdhq/purgd/compare/v0.2.5...v0.2.6
[0.2.5]: https://github.com/purgdhq/purgd/compare/v0.2.0...v0.2.5
[0.2.0]: https://github.com/purgdhq/purgd/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/purgdhq/purgd/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/purgdhq/purgd/releases/tag/v0.1.0
