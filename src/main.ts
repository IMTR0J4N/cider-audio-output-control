// Audio Output Plugin — Cider 2.x
import { defineCustomElement } from 'vue'
import type { App } from 'vue'
import { createPinia } from 'pinia'
import {
    definePluginContext,
    useCiderAudio,
    DialogAPI,
} from '@ciderapp/pluginkit'
import PluginConfig from './plugin.config'
import AudioOutputSettings from './components/AudioOutputSettings.vue'
import { enumerateOutputDevices, applySinkId } from './audioDevice'

// ── Pinia ─────────────────────────────────────────────────────────────────────
const pinia = createPinia()

function configureApp(app: App) {
    app.use(pinia)
}

// ── Plugin context ─────────────────────────────────────────────────────────────
const { plugin, setupConfig, customElementName } = definePluginContext({
    ...PluginConfig,
    CustomElements: {},

    setup() {
        // Register settings UI
        customElements.define(
            customElementName('settings'),
            defineCustomElement(AudioOutputSettings, { shadowRoot: false, configureApp })
        )
        this.SettingsElement = customElementName('settings')

        // Apply the configured device as soon as Cider's audio engine is ready
        const audio = useCiderAudio()
        audio.subscribe('ready', () => {
            applyConfiguredDevice()
        })

        // React to devices being plugged / unplugged
        navigator.mediaDevices.addEventListener('devicechange', () => {
            applyConfiguredDevice()
        })
    },
})

// ── Config (persisted by Cider) ────────────────────────────────────────────────
export const cfg = setupConfig({
    /** deviceId saved by the user — empty string = system default */
    deviceId: <string>'',
    /** Human-readable label cached for error messages */
    deviceLabel: <string>'System Default',
})

export function useConfig() {
    return cfg.value
}

// ── Core logic ─────────────────────────────────────────────────────────────────

/**
 * Reads the persisted device preference, checks availability,
 * applies it — or falls back to the system default with a user alert.
 *
 * Safe to call multiple times (idempotent when device is already set).
 */
async function applyConfiguredDevice(): Promise<void> {
    const deviceId    = cfg.value.deviceId
    const deviceLabel = cfg.value.deviceLabel || 'Selected device'

    // Nothing configured → let Cider use whatever default it has
    if (!deviceId) return

    const devices = await enumerateOutputDevices()
    const available = devices.some(d => d.deviceId === deviceId)

    if (!available) {
        // Device gone (unplugged, renamed, …) — fall back to system default
        await applySinkId('')
        DialogAPI.createAlert(
            `"${deviceLabel}" is not available.\n\nCider is now using your system's default audio output. Open the Audio Output settings to pick another device.`,
            'Audio Output — Device Unavailable'
        )
        return
    }

    const ok = await applySinkId(deviceId)
    if (!ok) {
        // setSinkId threw — fall back silently then notify
        await applySinkId('')
        DialogAPI.createAlert(
            `Could not switch to "${deviceLabel}".\n\nCider is now using your system's default audio output.`,
            'Audio Output — Error'
        )
    }
}

// ── Exports ────────────────────────────────────────────────────────────────────
export { customElementName }
export default plugin
