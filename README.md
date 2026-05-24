# Audio Output Control — Cider Plugin

A [Cider](https://cider.sh) plugin that lets you choose and persist a custom audio output device for Cider, with automatic fallback to the system default if the device becomes unavailable.

## Features

- **Device picker** — lists all audio output devices available on your system with friendly names
- **Instant apply** — switches the output immediately on click, no restart needed
- **Persistent** — remembers your choice across Cider restarts
- **Auto-fallback** — if the selected device is unplugged or unavailable at launch, Cider falls back to the system default and notifies you
- **Live detection** — automatically refreshes the device list when you plug or unplug a device

## Requirements

- Cider 2.5 or later
- Windows, macOS, or Linux

## Installation

### From the Cider Marketplace
Search for **Audio Output Control** in the Cider plugin marketplace.

### Manual install
1. Download the latest release ZIP
2. Extract it to your Cider plugins folder:
   - **Windows**: `%APPDATA%\C2Windows\plugins\com.tr0j4n.audio-output\`
   - **macOS**: `~/Library/Application Support/sh.cider.electron/plugins/com.tr0j4n.audio-output/`
   - **Linux**: `~/.config/sh.cider.electron/plugins/com.tr0j4n.audio-output/`
3. Restart Cider

## Usage

Open **Cider Settings → Plugins → Audio Output Control** and select your preferred output device from the list.

## Development

```bash
pnpm install
pnpm run dev        # start Vite dev server on port 3058
pnpm run build      # production build → dist/
pnpm run prepare-marketplace  # build + package → publish/com.tr0j4n.audio-output.zip
```

Enable **Vite mode** in Cider's developer menu and point it to `http://127.0.0.1:3058` to load the plugin from the dev server.

## License

MIT
