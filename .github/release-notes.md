# 2.1.1

The grid installs next to sv5ui 3. Nothing in the grid changes at run time.

## Changed

- The `sv5ui` peer range is `^2.7.0 || ^3.0.0-0`, so the grid installs next to
  sv5ui 3 and its release candidates without a peer conflict. The grid uses
  neither of the two things sv5ui 3.0.0 is set to remove, the `sv5ui/editor`
  subpath and the `mode-watcher` dependency.

This is the first release published through npm trusted publishing instead of
a stored token, still with provenance.

Every change, and why, is in
[CHANGELOG.md](https://github.com/ndlabdev/sv5ui-datagrid/blob/main/CHANGELOG.md).
