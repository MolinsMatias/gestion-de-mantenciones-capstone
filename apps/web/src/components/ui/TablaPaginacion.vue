<script setup lang="ts">
import { computed } from 'vue'
import Select from 'primevue/select'

const props = withDefaults(defineProps<{
  pagina: number
  paginas: number
  total: number
  porPagina: number
  cargando?: boolean
  etiqueta?: string
  opcionesTamano?: number[]
  mostrarTamano?: boolean
}>(), {
  cargando: false,
  etiqueta: 'registros',
  opcionesTamano: () => [10, 20, 50],
  mostrarTamano: true,
})

const emit = defineEmits<{
  'cambiar-pagina': [pagina: number]
  'cambiar-por-pagina': [tamano: number]
}>()

const opcionesSelect = computed(() =>
  props.opcionesTamano.map(valor => ({ label: `${valor} / pág.`, value: valor })),
)

const rango = computed(() => {
  if (!props.total) return { desde: 0, hasta: 0 }
  const desde = (props.pagina - 1) * props.porPagina + 1
  const hasta = Math.min(props.total, props.pagina * props.porPagina)
  return { desde, hasta }
})

const paginasVisibles = computed<(number | '...')[]>(() => {
  const totalPaginas = props.paginas
  if (totalPaginas <= 7) {
    return Array.from({ length: totalPaginas }, (_, i) => i + 1)
  }

  const actual = props.pagina
  const resultado: (number | '...')[] = [1]

  if (actual > 3) resultado.push('...')

  const inicio = Math.max(2, actual - 1)
  const fin = Math.min(totalPaginas - 1, actual + 1)
  for (let p = inicio; p <= fin; p++) resultado.push(p)

  if (actual < totalPaginas - 2) resultado.push('...')
  resultado.push(totalPaginas)

  return resultado
})
</script>

<template>
  <nav v-if="total > 0" :aria-label="`Paginación de ${etiqueta}`"
    class="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-700">
    <div class="flex flex-wrap items-center gap-3">
      <p aria-live="polite">
        Mostrando {{ rango.desde }}–{{ rango.hasta }} de {{ total }} {{ etiqueta }}
        <span class="text-slate-500">(página {{ pagina }} de {{ paginas }})</span>
      </p>
      <label v-if="mostrarTamano" class="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
        <span class="sr-only">Registros por página</span>
        <Select :model-value="porPagina" :options="opcionesSelect" option-label="label" option-value="value"
          :disabled="cargando" class="w-32"
          @update:model-value="valor => { if (typeof valor === 'number') emit('cambiar-por-pagina', valor) }" />
      </label>
    </div>

    <div class="flex flex-wrap items-center gap-1.5">
      <button type="button" :disabled="cargando || pagina <= 1"
        class="inline-flex h-[42px] items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        @click="emit('cambiar-pagina', pagina - 1)">
        Anterior
      </button>

      <template v-for="(item, idx) in paginasVisibles" :key="`${item}-${idx}`">
        <span v-if="item === '...'" class="px-2 text-slate-400" aria-hidden="true">…</span>
        <button v-else type="button" :disabled="cargando"
          :aria-current="item === pagina ? 'page' : undefined"
          class="inline-flex h-[42px] min-w-[42px] items-center justify-center rounded-lg border px-2.5 text-sm font-semibold transition-colors disabled:opacity-50"
          :class="item === pagina
            ? 'border-blue-600 bg-blue-600 text-white'
            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'"
          @click="item !== pagina && emit('cambiar-pagina', item)">
          {{ item }}
        </button>
      </template>

      <button type="button" :disabled="cargando || pagina >= paginas"
        class="inline-flex h-[42px] items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        @click="emit('cambiar-pagina', pagina + 1)">
        Siguiente
      </button>
    </div>
  </nav>
</template>
