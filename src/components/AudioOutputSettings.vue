<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { enumerateOutputDevices, applySinkId, isSinkIdSupported } from '../audioDevice'
import { useConfig } from '../main'

const config = useConfig()

// ── Local state ──────────────────────────────────────────────────────────────
const devices    = ref<MediaDeviceInfo[]>([])
const isLoading  = ref(false)
const applyingId = ref<string | null>(null)  // deviceId currently being applied
const supported  = ref(isSinkIdSupported())

// ── Computed ─────────────────────────────────────────────────────────────────

/** Label of the device the user has configured */
const configuredLabel = computed(() => {
    if (!config.deviceId) return 'System Default'
    return (
        devices.value.find(d => d.deviceId === config.deviceId)?.label ||
        config.deviceLabel ||
        'Unknown Device'
    )
})

/** True when the configured device actually appears in the current enumeration */
const isConfiguredDeviceAvailable = computed(() => {
    if (!config.deviceId) return true // system default is always available
    return devices.value.some(d => d.deviceId === config.deviceId)
})

// ── Methods ──────────────────────────────────────────────────────────────────

async function refresh() {
    isLoading.value = true
    devices.value   = await enumerateOutputDevices()
    isLoading.value = false
}

async function selectDevice(deviceId: string, label: string) {
    if (applyingId.value !== null) return

    applyingId.value = deviceId

    config.deviceId    = deviceId
    config.deviceLabel = label

    await applySinkId(deviceId)

    applyingId.value = null
}

onMounted(async () => {
    await refresh()
    navigator.mediaDevices.addEventListener('devicechange', refresh)
})

onUnmounted(() => {
    navigator.mediaDevices.removeEventListener('devicechange', refresh)
})
</script>

<template>
    <div class="ao plugin-base">

        <!-- ── Header ──────────────────────────────────────────────── -->
        <div class="ao-header">
            <div class="ao-header-icon">
                <svg viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                    <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/>
                </svg>
            </div>
            <div class="ao-header-text">
                <h2 class="ao-title">Audio Output</h2>
                <p class="ao-subtitle">Choose where Cider plays your music</p>
            </div>
        </div>

        <!-- ── Unsupported ────────────────────────────────────────── -->
        <div v-if="!supported" class="ao-banner ao-banner--error">
            <svg viewBox="0 0 24 24" fill="currentColor" class="ao-banner-icon">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/>
            </svg>
            <span>
                Audio output selection requires Cider 2.5+ with Electron 22+.
                <br>Please update Cider to use this plugin.
            </span>
        </div>

        <template v-else>

            <!-- ── Status card ────────────────────────────────────── -->
            <div
                class="ao-status"
                :class="{
                    'ao-status--ok':      isConfiguredDeviceAvailable,
                    'ao-status--warning': !isConfiguredDeviceAvailable,
                }"
            >
                <div class="ao-status-dot"></div>
                <div class="ao-status-body">
                    <span class="ao-status-eyebrow">
                        {{ isConfiguredDeviceAvailable ? 'ACTIVE OUTPUT' : 'DEVICE UNAVAILABLE — USING DEFAULT' }}
                    </span>
                    <span class="ao-status-name">{{ configuredLabel }}</span>
                </div>
                <svg
                    v-if="!isConfiguredDeviceAvailable"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    class="ao-status-warn-icon"
                >
                    <path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"/>
                </svg>
            </div>

            <!-- ── Device list ────────────────────────────────────── -->
            <div class="ao-section">
                <div class="ao-section-header">
                    <span class="ao-section-label">OUTPUT DEVICES</span>
                    <button
                        class="ao-refresh c-btn"
                        :disabled="isLoading"
                        @click="refresh"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            class="ao-refresh-icon"
                            :class="{ 'ao-spin': isLoading }"
                        >
                            <path d="M17.65 6.35C16.2 4.9 14.21 4 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08c-.82 2.33-3.04 4-5.65 4-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z"/>
                        </svg>
                        {{ isLoading ? 'Scanning…' : 'Refresh' }}
                    </button>
                </div>

                <div class="ao-device-list">

                    <!-- System Default -->
                    <button
                        class="ao-device"
                        :class="{ 'ao-device--selected': config.deviceId === '' }"
                        :disabled="applyingId !== null"
                        @click="selectDevice('', 'System Default')"
                    >
                        <svg viewBox="0 0 24 24" fill="currentColor" class="ao-device-icon">
                            <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02z"/>
                        </svg>
                        <span class="ao-device-name">System Default</span>
                        <span class="ao-device-tag">DEFAULT</span>
                        <span v-if="applyingId === ''" class="ao-device-spinner">
                            <svg viewBox="0 0 24 24" fill="currentColor" class="ao-spin">
                                <path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"/>
                            </svg>
                        </span>
                        <svg
                            v-else-if="config.deviceId === ''"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            class="ao-device-check"
                        >
                            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                        </svg>
                    </button>

                    <!-- Separator -->
                    <div v-if="devices.length > 0" class="ao-separator" />

                    <!-- Available devices -->
                    <button
                        v-for="device in devices"
                        :key="device.deviceId"
                        class="ao-device"
                        :class="{
                            'ao-device--selected':     config.deviceId === device.deviceId,
                            'ao-device--unavailable':  !isConfiguredDeviceAvailable && config.deviceId === device.deviceId,
                        }"
                        :disabled="applyingId !== null"
                        @click="selectDevice(device.deviceId, device.label || device.deviceId)"
                    >
                        <svg viewBox="0 0 24 24" fill="currentColor" class="ao-device-icon">
                            <path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92 1.61 0 2.92-1.31 2.92-2.92S19.61 16.08 18 16.08z"/>
                        </svg>
                        <span class="ao-device-name">
                            {{ device.label || `Device ${device.deviceId.slice(0, 8)}…` }}
                        </span>
                        <span v-if="applyingId === device.deviceId" class="ao-device-spinner">
                            <svg viewBox="0 0 24 24" fill="currentColor" class="ao-spin">
                                <path d="M12 4V1L8 5l4 4V6c3.31 0 6 2.69 6 6 0 1.01-.25 1.97-.7 2.8l1.46 1.46C19.54 15.03 20 13.57 20 12c0-4.42-3.58-8-8-8zm0 14c-3.31 0-6-2.69-6-6 0-1.01.25-1.97.7-2.8L5.24 7.74C4.46 8.97 4 10.43 4 12c0 4.42 3.58 8 8 8v3l4-4-4-4v3z"/>
                            </svg>
                        </span>
                        <svg
                            v-else-if="config.deviceId === device.deviceId"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            class="ao-device-check"
                        >
                            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"/>
                        </svg>
                    </button>

                    <!-- Loading skeleton -->
                    <template v-if="isLoading && devices.length === 0">
                        <div v-for="i in 3" :key="i" class="ao-skeleton" />
                    </template>

                    <!-- Empty state -->
                    <div v-if="!isLoading && devices.length === 0" class="ao-empty">
                        <svg viewBox="0 0 24 24" fill="currentColor" class="ao-empty-icon">
                            <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>
                        </svg>
                        <span>No audio devices detected.<br>Check your system audio settings and try Refresh.</span>
                    </div>
                </div>
            </div>

            <!-- ── Footer hint ─────────────────────────────────────── -->
            <p class="ao-hint">
                Cider will automatically switch to your chosen device on every launch.
                If the device is unavailable, it falls back to the system default.
            </p>

        </template>
    </div>
</template>

<style lang="scss" scoped>
// ── Layout ──────────────────────────────────────────────────────────────────
.ao {
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 18px;
    max-width: 500px;
    box-sizing: border-box;
}

// ── Header ───────────────────────────────────────────────────────────────────
.ao-header {
    display: flex;
    align-items: center;
    gap: 14px;
}

.ao-header-icon {
    width: 44px;
    height: 44px;
    border-radius: 12px;
    background: color-mix(in srgb, var(--keyColor, #fc3c44) 16%, transparent);
    color: var(--keyColor, #fc3c44);
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;

    svg {
        width: 22px;
        height: 22px;
    }
}

.ao-title {
    margin: 0;
    font-size: 1.25em;
    font-weight: 700;
    line-height: 1.2;
}

.ao-subtitle {
    margin: 3px 0 0;
    font-size: 0.82em;
    opacity: 0.5;
}

// ── Error banner ─────────────────────────────────────────────────────────────
.ao-banner {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 14px 16px;
    border-radius: 12px;
    font-size: 0.88em;
    line-height: 1.5;

    &--error {
        background: color-mix(in srgb, #ff3b30 10%, transparent);
        border: 1px solid color-mix(in srgb, #ff3b30 30%, transparent);
        color: #ff3b30;
    }
}

.ao-banner-icon {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
    margin-top: 1px;
}

// ── Status card ───────────────────────────────────────────────────────────────
.ao-status {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 16px;
    border-radius: 14px;
    border: 1px solid transparent;
    transition: background 0.25s ease, border-color 0.25s ease;

    &--ok {
        background: color-mix(in srgb, #34c759 8%, transparent);
        border-color: color-mix(in srgb, #34c759 25%, transparent);

        .ao-status-dot {
            background: #34c759;
            box-shadow: 0 0 8px #34c759;
        }
    }

    &--warning {
        background: color-mix(in srgb, #ff9f0a 8%, transparent);
        border-color: color-mix(in srgb, #ff9f0a 25%, transparent);

        .ao-status-dot {
            background: #ff9f0a;
            box-shadow: 0 0 8px #ff9f0a;
        }
    }
}

.ao-status-dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    flex-shrink: 0;
    transition: background 0.25s ease, box-shadow 0.25s ease;
}

.ao-status-body {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.ao-status-eyebrow {
    font-size: 0.62em;
    font-weight: 700;
    letter-spacing: 0.09em;
    opacity: 0.55;
    margin-bottom: 2px;
}

.ao-status-name {
    font-size: 0.95em;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.ao-status-warn-icon {
    width: 18px;
    height: 18px;
    color: #ff9f0a;
    flex-shrink: 0;
}

// ── Section header ────────────────────────────────────────────────────────────
.ao-section {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.ao-section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.ao-section-label {
    font-size: 0.68em;
    font-weight: 700;
    letter-spacing: 0.09em;
    opacity: 0.45;
}

.ao-refresh {
    display: flex;
    align-items: center;
    gap: 5px;
    font-size: 0.78em;
    padding: 4px 10px;

    &:disabled {
        opacity: 0.5;
        cursor: default;
    }
}

.ao-refresh-icon {
    width: 14px;
    height: 14px;
}

// ── Device list ───────────────────────────────────────────────────────────────
.ao-device-list {
    border-radius: 14px;
    border: 1px solid rgba(255, 255, 255, 0.07);
    background: rgba(255, 255, 255, 0.03);
    overflow: hidden;
    display: flex;
    flex-direction: column;
}

.ao-separator {
    height: 1px;
    background: rgba(255, 255, 255, 0.06);
    margin: 0;
}

.ao-device {
    display: flex;
    align-items: center;
    gap: 11px;
    padding: 13px 16px;
    background: transparent;
    border: none;
    color: inherit;
    text-align: left;
    cursor: pointer;
    transition: background 0.15s ease;
    width: 100%;

    &:hover:not(:disabled) {
        background: rgba(255, 255, 255, 0.05);
    }

    &:active:not(:disabled) {
        background: rgba(255, 255, 255, 0.09);
        transition: none;
    }

    &:disabled {
        cursor: default;
    }

    & + .ao-device {
        border-top: 1px solid rgba(255, 255, 255, 0.05);
    }

    &--selected {
        background: color-mix(in srgb, var(--keyColor, #fc3c44) 10%, transparent) !important;

        .ao-device-icon,
        .ao-device-name {
            color: var(--keyColor, #fc3c44);
        }
    }
}

.ao-device-icon {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
    opacity: 0.6;
    transition: color 0.15s ease, opacity 0.15s ease;
}

.ao-device-name {
    flex: 1;
    font-size: 0.9em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    transition: color 0.15s ease;
}

.ao-device-tag {
    font-size: 0.6em;
    font-weight: 700;
    letter-spacing: 0.07em;
    opacity: 0.35;
    flex-shrink: 0;
}

.ao-device-check {
    width: 16px;
    height: 16px;
    color: var(--keyColor, #fc3c44);
    flex-shrink: 0;
}

.ao-device-spinner {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
    opacity: 0.6;

    svg {
        width: 100%;
        height: 100%;
    }
}

// ── Skeleton loader ───────────────────────────────────────────────────────────
.ao-skeleton {
    height: 48px;
    border-top: 1px solid rgba(255, 255, 255, 0.05);
    background: linear-gradient(
        90deg,
        rgba(255,255,255,0.03) 0%,
        rgba(255,255,255,0.07) 50%,
        rgba(255,255,255,0.03) 100%
    );
    background-size: 200% 100%;
    animation: ao-shimmer 1.4s ease infinite;

    &:first-child {
        border-top: none;
    }
}

@keyframes ao-shimmer {
    0%   { background-position: 200% 0; }
    100% { background-position: -200% 0; }
}

// ── Empty state ───────────────────────────────────────────────────────────────
.ao-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 28px 20px;
    text-align: center;
    opacity: 0.4;
    font-size: 0.86em;
    line-height: 1.5;
}

.ao-empty-icon {
    width: 32px;
    height: 32px;
}

// ── Footer hint ───────────────────────────────────────────────────────────────
.ao-hint {
    font-size: 0.78em;
    opacity: 0.35;
    line-height: 1.6;
    margin: 0;
    text-align: center;
}

// ── Shared animation ──────────────────────────────────────────────────────────
.ao-spin {
    animation: ao-rotate 0.8s linear infinite;
    display: block;
}

@keyframes ao-rotate {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
}
</style>
