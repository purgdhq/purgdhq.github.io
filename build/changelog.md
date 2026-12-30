# Changelog

What changed in each version of purgd, the newest first.

## [Unreleased]

### Added

- **70 more known places,** such as Playwright browsers, Steam's graphics cache, ccache, Deno, Bazel and more browsers.
- **Old versions of tools:** Node.js, Rust, Python, Ruby and Java versions that a newer one replaced and no project names. They are never ticked for you.
- **The cache of each Flatpak app,** by the name of the app.

## [0.2.6] - 2026-12-30

A safety fix. Please update if you have 0.2.5 or older.

### Fixed

- **13 places that were Safe now need a look,** as they can hold something of yours. They are never ticked for you any more.
- **Edits and history:** the JetBrains cache, which has Local History, and the build files of yay and paru.
- **Chats, logs and crash reports** of your apps and your system.
- **Offline data of apps,** and Telegram media.
- **Developer tools:** the pnpm store, PyTorch models, and two folders of Codex.

## [0.2.5] - 2026-12-30

One list to look, choose and clean.

### Added

- **Everything that takes space is in the list,** also what purgd doesn't know. That is called Unknown, and is never ticked for you.
- **Clean right from the scan:** Space ticks, Enter explains, `c` cleans.
- **Open a folder** with →, to keep a part and clean the rest.
- **Sort** with `s`: safest, largest or oldest first.
- **Look at one folder** with `purgd scan .`
- **See what stays, and why,** with `purgd explain`.
- **Short options:** `purgd clean -y` doesn't ask, and `-s` scans first.

### Changed

- `purgd clean` uses your last scan, so you don't wait twice. Each item is still checked again before it moves.
- `purgd explain npm` works without a scan.
- What a program is using no longer counts as Safe.
- Build output and single files in Downloads can be ticked right in the list.
- After you run this version, 0.2.0 can no longer clean or restore on that computer.

### Removed

- `purgd scan --all` and `purgd clean --review`. The list now shows everything.

## [0.2.0] - 2026-12-29

A calmer terminal, and a tidier Downloads folder.

### Added

- **Old installers** in Downloads, and AppImages you don't use.
- **Copies** of files in Downloads that you also have somewhere else. One always stays.
- **Hidden space:** `purgd explain hidden` shows what no file accounts for, such as snapshots.
- **Moved folders:** AI models and Python packages are found where you moved them.

### Changed

- Screens change in place, and nothing jumps.
- After a clean, each item says whether it moved, or why not.
- After `purgd trash`, you see what you restored and what you deleted.
- `purgd clean` ends with exit code 1 if something couldn't be moved.
- After you run this version, 0.1 can no longer clean or restore on that computer.

### Fixed

- A key pressed too early no longer answers a question.
- Ctrl+C lets the current item finish, and says what moved.
- `purgd clean` no longer says "All tidy." while items still need a look.
- You see the whole path before you delete something for good.
- Commands that purgd suggests are safe to paste, also with unusual file names.
- Many smaller fixes.

## [0.1.1] - 2026-12-28

Calmer screens, and a safer installer.

### Added

- More known places, such as GPT4All, PyTorch and mamba.
- Podman storage and old system logs, each with the command that removes them.

### Changed

- Questions and lists go away once you answer.
- Narrow windows have a layout of their own.
- Ctrl+C ends with exit code 130, so `purgd clean && …` stops there.

### Fixed

- The terminal is always left as it was, also when purgd is stopped.
- Stopping the installer also stops its download.

## [0.1.0] - 2026-12-27

The first release.

### Added

- **Scan:** shows what takes space, from over 140 known places.
- **Explain:** says what each item is, and what happens if it goes.
- **Clean:** asks first, checks each item again, and moves it to the Trash.
- **Undo:** `purgd trash` restores, and `purgd history` shows what happened.
- **Other programs:** old Snap versions, unused Flatpak runtimes and old kernels, each with the command that removes them.
- **Your own rules,** to protect a folder or mark it as safe.
- **For scripts:** `--json` on every command.

[0.2.6]: https://github.com/purgdhq/purgd/compare/v0.2.5...v0.2.6
[0.2.5]: https://github.com/purgdhq/purgd/compare/v0.2.0...v0.2.5
[0.2.0]: https://github.com/purgdhq/purgd/compare/v0.1.1...v0.2.0
[0.1.1]: https://github.com/purgdhq/purgd/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/purgdhq/purgd/releases/tag/v0.1.0
