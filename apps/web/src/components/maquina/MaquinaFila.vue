<script setup lang="ts">
import { CubeIcon } from '@heroicons/vue/24/outline'
import type { MaquinaDetalle } from '../../types/maquina'

defineProps<{ maquina: MaquinaDetalle; seleccionada: boolean }>()
const emit = defineEmits<{ seleccionar: [id: string] }>()

function alSeleccionarFila(evento: MouseEvent, id: string): void {
  const objetivo = evento.target as HTMLElement | null
  const control = objetivo?.closest('a, button, input, select, textarea, [role="button"]')
  if (control && !control.hasAttribute('data-seleccion-fila')) return
  emit('seleccionar', id)
}
</script>

<template>
  <tr
    class="cursor-pointer border-t border-slate-100 transition-colors"
    :class="seleccionada ? 'bg-blue-50/90 hover:bg-blue-100/70' : 'hover:bg-slate-50'"
    @click="alSeleccionarFila($event, maquina.id)"
  >
    <td
      class="border-l-4 py-4 pl-4 pr-5 transition-colors"
      :class="seleccionada ? 'border-l-blue-600' : 'border-l-transparent'"
    >
      <button
        type="button"
        data-seleccion-fila
        :aria-pressed="seleccionada"
        class="flex w-full items-center gap-3 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600"
      >
        <span
          class="rounded-xl p-2 transition-colors"
          :class="seleccionada ? 'bg-blue-600 text-white shadow-xs' : 'bg-blue-100 text-blue-600'"
        >
          <CubeIcon class="size-5" aria-hidden="true" />
        </span>
        <span>
          <span class="block font-bold" :class="seleccionada ? 'text-blue-950' : 'text-slate-900'">
            {{ maquina.nombre }}
          </span>
          <span class="mt-1 block text-xs" :class="seleccionada ? 'text-blue-700' : 'text-slate-500'">
            {{ maquina.codigo_interno }} · {{ maquina.marcaNombre }}
          </span>
        </span>
      </button>
    </td>
    <td class="px-4 py-4 text-sm" :class="seleccionada ? 'font-medium text-slate-800' : 'text-slate-600'">
      {{ maquina.categoriaNombre }}
    </td>
    <td class="px-4 py-4 text-sm" :class="seleccionada ? 'font-medium text-slate-800' : 'text-slate-600'">
      {{ maquina.localNombre }}
    </td>
    <td class="px-4 py-4">
      <span
        class="whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold"
        :class="maquina.activo === true ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'"
      >
        {{ maquina.activo === true ? 'Activa' : maquina.activo === false ? 'Inactiva' : 'Sin definir' }}
      </span>
    </td>
  </tr>
</template>
