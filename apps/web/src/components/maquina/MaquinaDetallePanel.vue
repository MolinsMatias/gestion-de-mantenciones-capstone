<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { ArrowDownTrayIcon, ExclamationTriangleIcon, QrCodeIcon } from '@heroicons/vue/24/outline'
import QRCode from 'qrcode'
import type { MaquinaDetalle } from '../../types/maquina'
import { contenidoQrMaquina } from '../../utils/maquina-qr'

const DURACION_MINIMA_CARGA_MS = 220

const props = defineProps<{ maquina: MaquinaDetalle }>()
const imagenQr = ref('')
const cargandoQr = ref(false)
const errorQr = ref('')
let version = 0
let temporizador: ReturnType<typeof setTimeout> | undefined

function esperar(ms: number): Promise<void> {
  return new Promise(resolve => {
    temporizador = setTimeout(resolve, ms)
  })
}

watch(() => props.maquina.id, async (id) => {
  clearTimeout(temporizador)
  const actual = ++version
  imagenQr.value = ''
  errorQr.value = ''
  cargandoQr.value = true

  try {
    const [imagen] = await Promise.all([
      QRCode.toDataURL(contenidoQrMaquina(id), {
        width: 640,
        margin: 4,
        errorCorrectionLevel: 'M',
        color: { dark: '#0A1628', light: '#FFFFFF' },
      }),
      esperar(DURACION_MINIMA_CARGA_MS),
    ])
    if (actual === version) {
      imagenQr.value = imagen
    }
  } catch {
    if (actual === version) {
      errorQr.value = 'No se pudo generar el QR. Vuelve a seleccionar la máquina.'
    }
  } finally {
    if (actual === version) {
      cargandoQr.value = false
    }
  }
}, { immediate: true })

onBeforeUnmount(() => {
  version++
  clearTimeout(temporizador)
})

function descargarQr(): void {
  if (!imagenQr.value || cargandoQr.value) return
  const codigo = (props.maquina.codigo_interno || props.maquina.id).replace(/[^a-zA-Z0-9_-]/g, '_')
  const enlace = document.createElement('a')
  enlace.href = imagenQr.value
  enlace.download = `qr-${codigo}.png`
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
}
</script>

<template>
  <aside aria-labelledby="detalle-maquina-titulo" :aria-busy="cargandoQr"
    class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
    <div class="bg-gradient-to-br from-blue-500 to-blue-700 p-6 text-white">
      <div class="mb-4 flex items-center gap-2 text-sm text-blue-100">
        <QrCodeIcon class="size-5" aria-hidden="true" />Equipo seleccionado
      </div>
      <h2 id="detalle-maquina-titulo" class="text-xl font-bold">{{ maquina.nombre }}</h2>
      <p class="mt-2 text-sm text-blue-100">{{ maquina.codigo_interno }} · {{ maquina.localNombre }}</p>
    </div>

    <div class="p-6">
      <dl class="grid grid-cols-2 gap-4 text-sm">
        <div>
          <dt class="text-slate-500">Categoría</dt>
          <dd class="mt-1 font-semibold">{{ maquina.categoriaNombre }}</dd>
        </div>
        <div>
          <dt class="text-slate-500">Marca</dt>
          <dd class="mt-1 font-semibold">{{ maquina.marcaNombre }}</dd>
        </div>
        <div>
          <dt class="text-slate-500">Modelo</dt>
          <dd class="mt-1 font-semibold">{{ maquina.modelo || 'Sin modelo' }}</dd>
        </div>
        <div>
          <dt class="text-slate-500">Registro</dt>
          <dd class="mt-1 font-semibold">
            {{ maquina.activo === true ? 'Activo' : maquina.activo === false ? 'Inactivo' : 'Sin definir' }}
          </dd>
        </div>
      </dl>

      <div class="mt-6 flex items-center justify-center rounded-2xl border border-slate-100 bg-white p-3">
        <Transition mode="out-in"
          enter-active-class="transition-opacity duration-150 ease-out"
          enter-from-class="opacity-0"
          leave-active-class="transition-opacity duration-100 ease-in"
          leave-to-class="opacity-0">
          <div v-if="cargandoQr" key="qr-cargando" role="status" aria-live="polite"
            class="flex aspect-square w-full max-w-60 flex-col items-center justify-center gap-3 rounded-xl bg-slate-50 p-4 text-center motion-safe:animate-pulse">
            <div class="relative flex size-14 items-center justify-center rounded-2xl bg-blue-50">
              <QrCodeIcon class="size-7 text-blue-600" aria-hidden="true" />
              <span aria-hidden="true"
                class="absolute inset-0 rounded-2xl border-2 border-blue-200 border-t-blue-600 motion-safe:animate-spin" />
            </div>
            <p class="text-xs font-medium text-slate-500">Actualizando QR…</p>
          </div>

          <div v-else-if="errorQr" key="qr-error" role="alert"
            class="flex aspect-square w-full max-w-60 flex-col items-center justify-center gap-2 rounded-xl bg-red-50 p-4 text-center text-sm text-red-700">
            <ExclamationTriangleIcon class="size-6 shrink-0" aria-hidden="true" />
            <p>{{ errorQr }}</p>
          </div>

          <img v-else-if="imagenQr" :key="`qr-${maquina.id}`" :src="imagenQr"
            :alt="`Código QR de ${maquina.nombre}`" width="240" height="240"
            class="aspect-square h-auto w-full max-w-60" />

          <div v-else key="qr-vacio"
            class="flex aspect-square w-full max-w-60 flex-col items-center justify-center gap-2 rounded-xl bg-slate-50 p-4 text-center text-sm text-slate-500">
            <QrCodeIcon class="size-6 text-slate-400" aria-hidden="true" />
            <p>Sin QR disponible.</p>
          </div>
        </Transition>
      </div>

      <p class="mt-4 text-xs leading-relaxed text-slate-500">
        El QR contiene el UUID de la máquina y mantiene el mismo identificador al reimprimir.
      </p>

      <button type="button" :disabled="!imagenQr || cargandoQr" @click="descargarQr"
        class="mt-5 flex h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
        <ArrowDownTrayIcon class="size-5" aria-hidden="true" />Descargar QR en PNG
      </button>
    </div>
  </aside>
</template>
