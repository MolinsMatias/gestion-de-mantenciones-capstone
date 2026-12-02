<script setup lang="ts">
import { onScopeDispose, ref, watch } from 'vue'
import { ArrowTopRightOnSquareIcon, PhotoIcon } from '@heroicons/vue/24/outline'
import {
  fechaMantencion,
  obtenerEnlacesEvidencias,
  puedeAbrirEvidencias,
  type EvidenciaMantencion,
} from '../../services/mantencion.service'

const props = defineProps<{ evidencias: EvidenciaMantencion[] }>()
const cargando = ref(false)
const error = ref('')
const urls = ref<Record<string, string>>({})
const imagenesConError = ref<Record<string, boolean>>({})
let version = 0

async function cargarImagenes(): Promise<void> {
  const actual = ++version
  error.value = ''
  imagenesConError.value = {}

  const rutas = props.evidencias
    .map(archivo => archivo.archivo_path?.trim() ?? '')
    .filter(Boolean)

  if (!rutas.length || !puedeAbrirEvidencias) {
    urls.value = {}
    cargando.value = false
    return
  }

  cargando.value = true
  try {
    const mapa = await obtenerEnlacesEvidencias(rutas)
    if (actual !== version) return
    const siguientes: Record<string, string> = {}
    for (const archivo of props.evidencias) {
      const ruta = archivo.archivo_path?.trim()
      const url = ruta ? mapa.get(ruta) : undefined
      if (url) siguientes[archivo.id] = url
    }
    urls.value = siguientes
  } catch {
    if (actual === version) {
      error.value = 'No se pudieron cargar las fotos adjuntas. Revisa los permisos y la ruta en Storage.'
    }
  } finally {
    if (actual === version) {
      cargando.value = false
    }
  }
}

watch(() => props.evidencias, () => {
  void cargarImagenes()
}, { immediate: true })

onScopeDispose(() => {
  version++
})

function marcarErrorImagen(id: string): void {
  imagenesConError.value = { ...imagenesConError.value, [id]: true }
}
</script>

<template>
  <div>
    <p v-if="!evidencias.length" class="text-sm text-slate-500">Sin evidencias disponibles.</p>
    <ul v-else class="grid gap-4 sm:grid-cols-2">
      <li v-for="(archivo, indice) in evidencias" :key="archivo.id"
        class="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-sm shadow-xs">
        <div class="relative flex aspect-video items-center justify-center bg-slate-100">
          <div v-if="cargando && archivo.archivo_path && !urls[archivo.id]" role="status"
            class="flex flex-col items-center gap-2 text-xs text-slate-500 motion-safe:animate-pulse">
            <PhotoIcon class="size-7 text-slate-400" aria-hidden="true" />
            <span>Cargando foto…</span>
          </div>
          <img
            v-else-if="urls[archivo.id] && !imagenesConError[archivo.id]"
            :src="urls[archivo.id]"
            :alt="archivo.descripcion || `Foto adjunta ${indice + 1}`"
            class="h-full w-full object-contain"
            loading="lazy"
            @error="marcarErrorImagen(archivo.id)"
          />
          <div v-else class="flex flex-col items-center gap-2 p-4 text-center text-xs text-slate-500">
            <PhotoIcon class="size-7 text-slate-400" aria-hidden="true" />
            <span>{{ archivo.archivo_path ? 'Vista previa no disponible' : 'Sin archivo adjunto' }}</span>
          </div>
        </div>

        <div class="flex flex-1 flex-col justify-between gap-2 p-3">
          <div>
            <p class="whitespace-pre-wrap break-words font-medium text-slate-800">
              {{ archivo.descripcion || `Foto adjunta ${indice + 1}` }}
            </p>
            <p v-if="archivo.created_at" class="mt-1 text-xs text-slate-500">
              {{ fechaMantencion(archivo.created_at) }}
            </p>
          </div>
          <a v-if="urls[archivo.id]" :href="urls[archivo.id]" target="_blank" rel="noopener noreferrer"
            class="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline">
            <ArrowTopRightOnSquareIcon class="size-4" aria-hidden="true" />
            Abrir en nueva pestaña
          </a>
        </div>
      </li>
    </ul>
    <div v-if="error" role="alert" class="mt-3 flex items-center justify-between gap-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
      <span>{{ error }}</span>
      <button type="button" class="shrink-0 font-semibold underline hover:no-underline" @click="cargarImagenes">
        Reintentar
      </button>
    </div>
  </div>
</template>
