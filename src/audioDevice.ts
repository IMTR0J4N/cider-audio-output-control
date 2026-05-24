import { useCiderAudio } from '@ciderapp/pluginkit'

// Chromium only populates device labels after a getUserMedia grant.
// The grant persists for the session — we only need it once.
let labelsGranted = false

/**
 * Returns all audio output devices available on the system.
 */
export async function enumerateOutputDevices(): Promise<MediaDeviceInfo[]> {
    if (!labelsGranted) {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            stream.getTracks().forEach(t => t.stop())
            labelsGranted = true
        } catch {
            // Permission denied or no mic — labels may be empty but list still works
        }
    }

    try {
        const all = await navigator.mediaDevices.enumerateDevices()
        // 'default' is a virtual alias Chromium adds — we surface it via "System Default"
        return all.filter(d => d.kind === 'audiooutput' && d.deviceId !== 'default')
    } catch {
        return []
    }
}

/**
 * Apply an audio sink to Cider's AudioContext.
 * Pass '' (empty string) to reset to the system default.
 * Returns true on success, false otherwise.
 */
export async function applySinkId(deviceId: string): Promise<boolean> {
    const audio = useCiderAudio()
    const ctx = audio.context as AudioContext & { setSinkId?: (id: string) => Promise<void> }

    if (!ctx) {
        console.warn('[audio-output] ⏳ AudioContext not available yet — preference saved, will apply on audio ready')
        return false
    }

    if (typeof ctx.setSinkId !== 'function') {
        console.warn('[audio-output] ❌ setSinkId is not supported on this AudioContext')
        return false
    }

    try {
        await ctx.setSinkId(deviceId)
        console.log(`[audio-output] ✅ Sink set to: "${deviceId || 'system default'}"`)
        return true
    } catch (e) {
        console.error('[audio-output] ❌ setSinkId failed:', e)
        return false
    }
}

/**
 * Check whether setSinkId is available in the current Cider/Electron environment.
 * Uses prototype detection so it works before the AudioContext is instantiated.
 */
export function isSinkIdSupported(): boolean {
    // Prototype check — works even before Cider's AudioContext is ready
    if (typeof AudioContext !== 'undefined' && 'setSinkId' in AudioContext.prototype) {
        return true
    }
    // Fallback: check a live instance if one already exists
    const audio = useCiderAudio()
    const ctx = audio.context as any
    return !!ctx && typeof ctx.setSinkId === 'function'
}
