<script setup lang="ts">
import { onMounted, onScopeDispose, ref } from 'vue'
import Dialog from 'primevue/dialog'
import {
  fechaMantencion,
  obtenerEvidenciasMantencion,
  type EvidenciaMantencion,
  type FilaMantencion,
} from '../../services/mantencion.service'
import MantencionEvidencias from './MantencionEvidencias.vue'

const props = defineProps<{ fila: FilaMantencion }>()
const emit = defineEmits<{ cerrar: []; verDetalle: [] }>()

const evidencias = ref<EvidenciaMantencion[]>([])
const cargando = ref(true)
const error = ref('')
const solicitud = new AbortController()

onMounted(async () => {
  try {
    const datos = await obtenerEvidenciasMantencion(props.fila.id, solicitud.signal)
    if (!solicitud.signal.aborted) evidencias.value = datos
  } catch {
    if (!solicitud.signal.aborted) {
      error.value = 'No se pudieron cargar las fotos adjuntas de esta mantención.'
    }
  } finally {
    if (!solicitud.signal.aborted) cargando.value = false
  }
})

onScopeDispose(() => solicitud.abort())
</script>

<template>
  <Dialog :visible="true" modal block-scroll :draggable="false"
    :style="{ width: 'min(48rem, calc(100vw - 2rem))', maxHeight: '90dvh' }"
    @update:visible="visible => { if (!visible) emit('cerrar') }">
    <template #header>
      <div class="min-w-0">
        <h2 class="text-lg font-bold text-slate-900">
          {{ fila.totalEvidencias === 1 ? 'Foto adjunta de mantención' : 'Fotos adjuntas de mantención' }}
        </h2>
        <p class="truncate text-sm text-slate-500">
          {{ fila.maquina?.nombre ?? 'Máquina no disponible' }} · {{ fechaMantencion(fila.finalizada_at) }}
        </p>
      </div>
    </template>

    <div tabindex="-1" autofocus class="space-y-4 py-2 outline-none">
      <p v-if="cargando" role="status" class="text-sm text-slate-600">Cargando fotos adjuntas…</p>
      <p v-else-if="error" role="alert" class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ error }}</p>
      <MantencionEvidencias v-else :evidencias="evidencias" />

      <div class="flex justify-end gap-3 border-t border-slate-200 pt-4">
        <button type="button"
          class="inline-flex h-[42px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          @click="emit('verDetalle')">
          Ver detalle completo
        </button>
      </div>
    </div>
  </Dialog>
</template>
