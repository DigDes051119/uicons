# Uicons Studio

Uicons Studio is an offline desktop catalog for the bundled Flaticon Uicons Regular Rounded pack. The desktop app is built with Electron. Its local catalog can search English icon names and common Russian equivalents, copy SVG source, save favorites, and expose the pack to MCP-compatible agents.

## Download

The current installer is published on GitHub Releases:

<https://github.com/DigDes051119/uicons/releases/latest>

Send this link to colleagues. They install the app once; subsequent versions arrive automatically.

## Build the Windows installer

Install dependencies and create the Windows installer:

```powershell
npm install
npm run build:win
```

The NSIS installer is written to `outputs/Uicons-Studio-Setup-<version>.exe`. The standalone MCP runtime is bundled inside the installed app under `resources/mcp`, so colleagues do not need to keep a separate `mcp` folder next to the executable.

## Updates for colleagues

The app is installed once and then updates itself from GitHub Releases:

- on launch and every 6 hours it checks `DigDes051119/uicons` for a newer version;
- the new installer is downloaded in the background;
- when the download finishes, the app asks to restart and apply the update.

The update source is configured in `package.json`:

```json
"publish": [
  {
    "provider": "github",
    "owner": "DigDes051119",
    "repo": "uicons",
    "releaseType": "release"
  }
]
```

Auto-update works for a public repository. For a private repository the app would need a GitHub token, which should not be embedded in a distributed build — use a separate update server in that case.

## Publish a release

The recommended path is GitHub Actions. The workflow in `.github/workflows/release.yml` builds and publishes a release when a version tag is pushed:

```powershell
npm version 1.0.2 --no-git-tag-version
git add package.json package-lock.json
git commit -m "Release 1.0.2"
git tag v1.0.2
git push origin main --tags
```

The workflow sets the package version from the tag, builds the installer, and uploads the installer, `latest.yml`, and blockmap to GitHub Releases. Installed clients then pick up `1.0.2` automatically.

To publish from a local machine instead:

```powershell
$env:GH_TOKEN = "github_token_with_repo_access"
npm run release:win
```

## Code signing

The current build is unsigned. It works, but Windows SmartScreen may warn colleagues on first install. For a cleaner rollout, sign the installer with a Windows code-signing certificate and configure `certificateFile`/`certificatePassword` or sign in CI.

## Run the MCP server

Open the app's MCP panel and copy the client configuration. It points to the bundled MCP runtime, so MCP clients do not need a separate Node.js installation:

```json
{
  "mcpServers": {
    "uicons": {
      "command": "C:\\path\\to\\resources\\mcp\\node.exe",
      "args": ["C:\\path\\to\\resources\\mcp\\server.cjs"]
    }
  }
}
```

Tools: `search_icons`, `get_icon_svg`, and `get_pack_info`. Resource URIs: `uicons://pack/info` and `uicons://icons/{name}`.

## Attribution

Uicons by [Flaticon](https://www.flaticon.com/uicons). Review the [Flaticon license](https://www.flaticon.com/legal) for usage conditions.

Russian search aliases are derived from the [MUSE](https://github.com/facebookresearch/MUSE) Russian–English dictionary and filtered to the pack's vocabulary.
