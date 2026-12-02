<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { BuildingStorefrontIcon, CpuChipIcon, WrenchScrewdriverIcon } from '@heroicons/vue/24/outline'
import { supabase } from '../../services/supabase'
import KpiCard from './KpiCard.vue'

const props = defineProps<{ actualizacion: Date | null; esperarInicial?: boolean }>()
type Volumen = { total_recintos: number; total_equipos: number; mantenciones_mes: number; mes_chile: string }
const volumen = ref<Volumen | null>(null)
const cargando = ref(true)
const error = ref(false)
let controller: AbortController | null = null
let version = 0

function esVolumen(dato: unknown): dato is Volumen {
  if (!dato || typeof dato !== 'object') return false
  const v = dato as Record<string, unknown>
  return typeof v.mes_chile === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v.mes_chile) &&
    [v.total_recintos, v.total_equipos, v.mantenciones_mes]
      .every(n => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0)
}

function mesVisible(mes: string): string {
  return new Intl.DateTimeFormat('es-CL', { month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(mes + '-01T00:00:00Z'))
}

async function cargarVolumen(): Promise<void> {
  controller?.abort()
  const solicitud = new AbortController()
  controller = solicitud
  const actual = ++version

  cargando.value = true
  error.value = false

  try {
    const { data, error: errorRpc } = await supabase.rpc('obtener_volumen_monitor')
      .abortSignal(solicitud.signal)
    if (actual !== version || solicitud.signal.aborted) return
    if (errorRpc || !esVolumen(data)) throw new Error('No se pudieron obtener los totales.')
    volumen.value = data
  } catch {
    if (actual === version && !solicitud.signal.aborted) {
      error.value = true
    }
  } finally {
    if (actual === version && !solicitud.signal.aborted) {
      cargando.value = false
      if (controller === solicitud) controller = null
    }
  }
}

onMounted(() => {
  void cargarVolumen()
})

watch(
  () => props.actualizacion,
  (nuevaFecha, prev) => {
    if (!nuevaFecha) return
    // Evita una segunda llamada cuando el store completa su carga inicial (null -> Date).
    if (prev === null && (cargando.value || volumen.value !== null) && !error.value) {
      return
    }
    void cargarVolumen()
  },
)

onBeforeUnmount(() => {
  version++
  controller?.abort()
  controller = null
})
</script>

<template>
  <section class="mb-8" aria-label="Volumen de operación" :aria-busy="cargando || esperarInicial">
    <h2 class="mb-3 text-lg font-bold text-slate-900">Volumen de operación</h2>

    <div v-if="esperarInicial || (cargando && !volumen)" role="status"
      class="grid gap-4 motion-safe:animate-pulse md:grid-cols-3">
      <span class="sr-only">Cargando totales de operación…</span>
      <article v-for="n in 3" :key="n" aria-hidden="true"
        class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div class="flex items-center justify-between gap-4">
          <div class="h-4 w-36 rounded bg-slate-200" />
          <div class="size-7 shrink-0 rounded-lg bg-blue-50" />
        </div>
        <div class="mt-5 flex items-center justify-between gap-4">
          <div class="h-10 w-20 rounded-lg bg-slate-200" />
        </div>
      </article>
    </div>

    <div v-else-if="error && !volumen" role="alert" class="rounded-xl bg-red-50 p-4 text-sm text-red-700">
      No se pudieron cargar los totales.
      <button type="button" class="ml-2 font-semibold underline" @click="cargarVolumen">Reintentar</button>
    </div>

    <div v-else-if="volumen" class="grid gap-4 transition-opacity duration-150 md:grid-cols-3"
      :class="{ 'opacity-75': cargando }">
      <KpiCard label="Recintos registrados" :value="volumen.total_recintos" :icon="BuildingStorefrontIcon" />
      <KpiCard :label="'Mantenciones recibidas · ' + mesVisible(volumen.mes_chile)" :value="volumen.mantenciones_mes"
        :icon="WrenchScrewdriverIcon" />
      <KpiCard label="Maquinas registradas" :value="volumen.total_equipos" :icon="CpuChipIcon" />
    </div>
  </section>
</template>
