<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { computed, onScopeDispose, ref, watch } from 'vue'
import Select from 'primevue/select'
import { PhotoIcon } from '@heroicons/vue/24/outline'
import ExportarHistorialDialog from '../components/mantencion/ExportarHistorialDialog.vue'
import type { FiltrosHistorial } from '../types/exportacion'
import MantencionDetalle from '../components/mantencion/MantencionDetalle.vue'
import MantencionFotosDialog from '../components/mantencion/MantencionFotosDialog.vue'
import CargaSeccion from '../components/layout/CargaSeccion.vue'
import TablaPaginacion from '../components/ui/TablaPaginacion.vue'
import { useCargaInicial } from '../composables/useCargaInicial'
import {
  etiquetaMantencion, fechaMantencion, obtenerLocalesMantenciones, obtenerMaquinasMantenciones, obtenerMaquinasDelHistorialLocal, obtenerMantenciones, POR_PAGINA,
  type FilaMantencion, type LocalMantencion, type MaquinaMantencion, obtenerTecnicosMantenciones
} from '../services/mantencion.service'

const filtrosExportacion = ref<FiltrosHistorial | null>(null)
function abrirExportacion() {
  if (cargando.value || !cargado.value || error.value) return
  filtrosExportacion.value = { localId: localId.value, maquinaId: maquinaId.value, tipo: tipo.value, estado: estado.value, tecnicoId: tecnicoId.value }
}

const filas = ref<FilaMantencion[]>([])
const locales = ref<LocalMantencion[]>([])
const maquinas = ref<MaquinaMantencion[]>([])
const seleccion = ref<FilaMantencion | null>(null)
const fotosSeleccion = ref<FilaMantencion | null>(null)
function abrirDetalleDesdeFotos() {
  if (!fotosSeleccion.value) return
  seleccion.value = fotosSeleccion.value
  fotosSeleccion.value = null
}
const localId = ref('')
const tipo = ref('')
const estado = ref('')
const maquinaId = ref('')
const tecnicoId = ref('')
const tecnicos = ref<{ id: string; nombre: string }[]>([])
const historialLocal = ref<{ localId: string; ids: Set<string> } | null>(null)
const opcionesMaquinaListas = computed(() => !localId.value || historialLocal.value?.localId === localId.value)
const maquinasDisponibles = computed(() => {
  if (!localId.value) return maquinas.value
  const historial = historialLocal.value
  return historial?.localId === localId.value
    ? maquinas.value.filter(maquina => historial.ids.has(maquina.id))
    : []
})

const opcionesLocales = computed(() => [
  { id: '', nombre: 'Todos los locales' },
  ...locales.value,
])

const opcionesMaquinas = computed(() => {
  const primeraEtiqueta = !opcionesMaquinaListas.value
    ? (cargando.value ? 'Cargando máquinas…' : 'Opciones no disponibles')
    : localId.value && !maquinasDisponibles.value.length
      ? 'Sin máquinas en este historial'
      : 'Todas las máquinas'
  return [
    { id: '', nombre: primeraEtiqueta, etiqueta: primeraEtiqueta },
    ...maquinasDisponibles.value.map(m => ({
      id: m.id,
      nombre: m.nombre,
      codigo_interno: m.codigo_interno,
      etiqueta: `${m.nombre} · ${m.codigo_interno}`,
    })),
  ]
})

const opcionesTecnicos = computed(() => [
  { id: '', nombre: 'Todos los técnicos' },
  ...tecnicos.value,
])

const opcionesTipo = [
  { label: 'Todos los tipos', value: '' },
  { label: 'Inspección', value: 'inspeccion' },
  { label: 'Preventiva', value: 'preventiva' },
  { label: 'Correctiva', value: 'correctiva' },
]

const opcionesEstado = [
  { label: 'Todos los estados', value: '' },
  { label: 'Operativa', value: 'operativa' },
  { label: 'Operativa con observaciones', value: 'operativa_con_observaciones' },
  { label: 'Fuera de servicio', value: 'fuera_de_servicio' },
]

const pagina = ref(1)
const porPagina = ref(POR_PAGINA)
const ascendente = ref(false)
const total = ref(0)
const cargando = ref(false)
const cargado = ref(false)
const error = ref('')
const paginas = computed(() => Math.max(1, Math.ceil(total.value / porPagina.value)))
let controller: AbortController | undefined

async function cargar(destino: number, filtros = { localId: localId.value, maquinaId: maquinaId.value, tipo: tipo.value, estado: estado.value, tecnicoId: tecnicoId.value }, recargarCatalogos = false) {
  controller?.abort()
  const actual = new AbortController()
  controller = actual
  cargando.value = true
  error.value = ''
  try {
    const recargar = recargarCatalogos || !cargado.value
    const local = filtros.localId
    const historial = historialLocal.value
    const [opciones, opcionesTecnicos, equipos, ids] = await Promise.all([
      recargar ? obtenerLocalesMantenciones(actual.signal) : locales.value,
      recargar ? obtenerTecnicosMantenciones(actual.signal) : tecnicos.value,
      recargar ? obtenerMaquinasMantenciones(actual.signal) : maquinas.value,
      !local ? null
        : !recargar && historial?.localId === local ? historial.ids
          : obtenerMaquinasDelHistorialLocal(local, actual.signal),
    ])
    let nuevaPagina = destino
    let resultado = await obtenerMantenciones({ ...filtros, pagina: nuevaPagina, porPagina: porPagina.value, ascendente: ascendente.value }, opciones, actual.signal)
    const ultima = Math.max(1, Math.ceil(resultado.total / porPagina.value))
    if (nuevaPagina > ultima) {
      nuevaPagina = ultima
      resultado = await obtenerMantenciones({ ...filtros, pagina: nuevaPagina, porPagina: porPagina.value, ascendente: ascendente.value }, opciones, actual.signal)
    }
    if (actual.signal.aborted) return
    locales.value = opciones
    tecnicos.value = opcionesTecnicos
    maquinas.value = equipos
    historialLocal.value = ids ? { localId: local, ids } : null
    filas.value = resultado.filas
    total.value = resultado.total
    pagina.value = nuevaPagina
    cargado.value = true
  } catch (fallo) {
    if (actual.signal.aborted) return
    console.error('[Mantenciones] Error al consultar:', fallo)
    error.value = 'No se pudieron consultar las mantenciones. Intenta actualizar.'
  } finally {
    if (!actual.signal.aborted) cargando.value = false
  }
}

// El filtro de máquina anterior no debe aplicarse al cambiar de recinto.
watch(localId, () => { maquinaId.value = '' }, { flush: 'sync' })
watch([localId, maquinaId, tipo, estado, tecnicoId, porPagina, ascendente], () => {
  void cargar(1)
})

const mostrandoCargaInicial = useCargaInicial(() => cargar(1))
onScopeDispose(() => controller?.abort())
</script>

<template>
  <section aria-labelledby="titulo-mantenciones">
    <header class="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 id="titulo-mantenciones" class="text-2xl font-bold text-slate-900">Mantenciones</h1>
        <p class="mt-1 text-sm text-slate-600">Consulta los registros recibidos desde la app del técnico.</p>
      </div>
      <div class="flex flex-wrap gap-3">
        <button type="button" :disabled="cargando || mostrandoCargaInicial"
          class="inline-flex h-[42px] items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 disabled:opacity-50"
          @click="cargar(error ? 1 : pagina, undefined, true)">
          {{ cargando && !mostrandoCargaInicial ? 'Actualizando…' : 'Actualizar' }}
        </button>
        <button type="button" :disabled="cargando || mostrandoCargaInicial || !cargado || !!error"
          class="inline-flex h-[42px] items-center justify-center rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white disabled:opacity-50"
          @click="abrirExportacion">Exportar historial</button>
        <RouterLink :to="{ name: 'generar-informe', query: localId ? { local: localId } : {} }"
          class="inline-flex h-[42px] items-center justify-center rounded-xl border border-blue-200 bg-blue-50 px-4 text-sm font-semibold text-blue-700">
          Generar informe
        </RouterLink>
      </div>
    </header>
    <CargaSeccion v-if="mostrandoCargaInicial" variante="tabla" mensaje="Cargando mantenciones…" />
    <template v-else>
      <p v-if="error" role="alert" class="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ error }}</p>
      <template v-if="cargado">
        <div class="mb-4 flex flex-wrap items-end gap-3">
          <label for="filtro-local" class="grid gap-1 text-sm font-medium text-slate-700">
            Local
            <Select id="filtro-local" input-id="filtro-local" v-model="localId"
              :options="opcionesLocales" option-label="nombre" option-value="id"
              placeholder="Todos los locales"
              filter filter-placeholder="Buscar local…"
              empty-message="No hay locales disponibles" empty-filter-message="No se encontraron coincidencias"
              class="w-full min-w-48 sm:w-56" />
          </label>
          <label for="filtro-maquina" class="grid min-w-0 gap-1 text-sm font-medium text-slate-700">
            Máquina
            <Select id="filtro-maquina" input-id="filtro-maquina" v-model="maquinaId"
              :options="opcionesMaquinas" option-label="etiqueta" option-value="id"
              placeholder="Todas las máquinas"
              filter filter-placeholder="Buscar máquina…"
              empty-message="No hay máquinas disponibles" empty-filter-message="No se encontraron coincidencias"
              :disabled="!opcionesMaquinaListas"
              class="w-full max-w-72 disabled:opacity-60" />
          </label>
          <label for="filtro-tecnico" class="grid gap-1 text-sm font-medium text-slate-700">
            Técnico
            <Select id="filtro-tecnico" input-id="filtro-tecnico" v-model="tecnicoId"
              :options="opcionesTecnicos" option-label="nombre" option-value="id"
              placeholder="Todos los técnicos"
              filter filter-placeholder="Buscar técnico…"
              empty-message="No hay técnicos disponibles" empty-filter-message="No se encontraron coincidencias"
              class="w-full min-w-44 sm:w-52" />
          </label>
          <label for="filtro-tipo" class="grid gap-1 text-sm font-medium text-slate-700">
            Tipo
            <Select id="filtro-tipo" input-id="filtro-tipo" v-model="tipo"
              :options="opcionesTipo" option-label="label" option-value="value"
              placeholder="Todos los tipos"
              class="w-full min-w-40 sm:w-44" />
          </label>
          <label for="filtro-estado" class="grid gap-1 text-sm font-medium text-slate-700">
            Estado final del equipo
            <Select id="filtro-estado" input-id="filtro-estado" v-model="estado"
              :options="opcionesEstado" option-label="label" option-value="value"
              placeholder="Todos los estados"
              class="w-full min-w-44 sm:w-56" />
          </label>
          <button v-if="localId || maquinaId || tipo || estado || tecnicoId" type="button"
            class="px-2 py-2 text-sm font-semibold text-blue-700 hover:underline"
            @click="localId = ''; maquinaId = ''; tipo = ''; estado = ''; tecnicoId = ''">
            Limpiar filtros
          </button>
          <p role="status" class="py-2 text-sm text-slate-500">{{ cargando ? 'Buscando mantenciones…' : '' }}</p>
        </div>
        <div :aria-busy="cargando"
          class="overflow-x-auto rounded-2xl border border-slate-200 bg-white transition-opacity duration-150"
          :class="{ 'opacity-60 pointer-events-none': cargando }">
          <table class="w-full text-left text-sm text-slate-800">
            <thead class="bg-slate-50 text-slate-700">
              <tr>
                <th scope="col" class="p-3">
                  <button type="button" class="inline-flex items-center gap-1 font-semibold hover:text-slate-900"
                    @click="ascendente = !ascendente">
                    Finalizada (Chile)
                    <span aria-hidden="true">{{ ascendente ? '↑' : '↓' }}</span>
                  </button>
                </th>
                <th scope="col" class="p-3">Local registrado</th>
                <th scope="col" class="p-3">Máquina</th>
                <th scope="col" class="p-3">Técnico</th>
                <th scope="col" class="p-3">Tipo</th>
                <th scope="col" class="p-3">Estado final</th>
                <th scope="col" class="p-3">Detalle</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="fila in filas" :key="fila.id" class="border-t border-slate-100">
                <td class="p-3 whitespace-nowrap">{{ fechaMantencion(fila.finalizada_at) }}</td>
                <td class="p-3">{{ fila.local?.nombre ?? 'No disponible' }}</td>
                <td class="p-3">
                  {{ fila.maquina?.nombre ?? 'No disponible' }}
                  <span v-if="fila.maquina?.codigo_interno" class="block text-xs text-slate-500">
                    {{ fila.maquina.codigo_interno }}
                  </span>
                </td>
                <td class="p-3">{{ fila.tecnico ?? 'Sin registro' }}</td>
                <td class="p-3">{{ etiquetaMantencion(fila.tipo) }}</td>
                <td class="p-3">{{ etiquetaMantencion(fila.estado_equipo_final) }}</td>
                <td class="p-3">
                  <div class="flex flex-wrap items-center gap-2">
                    <button type="button" class="font-semibold text-blue-700 hover:underline"
                      :aria-label="`Ver detalle de ${fila.maquina?.nombre ?? 'mantención'} · ${fechaMantencion(fila.finalizada_at)}`"
                      @click="seleccion = fila">Ver detalle</button>
                    <button v-if="fila.totalEvidencias > 0" type="button"
                      class="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                      :aria-label="`Ver ${fila.totalEvidencias === 1 ? 'foto adjunta' : `${fila.totalEvidencias} fotos adjuntas`} de ${fila.maquina?.nombre ?? 'mantención'}`"
                      @click="fotosSeleccion = fila">
                      <PhotoIcon class="size-3.5" aria-hidden="true" />
                      <span>{{ fila.totalEvidencias === 1 ? 'Foto adjunta' : `${fila.totalEvidencias} fotos` }}</span>
                    </button>
                  </div>
                </td>
              </tr>
              <tr v-if="!filas.length && !error">
                <td colspan="7" class="p-8 text-center text-slate-600">No hay registros para estos filtros.</td>
              </tr>
            </tbody>
          </table>
        </div>
        <TablaPaginacion :pagina="pagina" :paginas="paginas" :total="total" :por-pagina="porPagina"
          :cargando="cargando" etiqueta="mantenciones" @cambiar-pagina="cargar($event)"
          @cambiar-por-pagina="porPagina = $event" />
      </template>
    </template>
    <ExportarHistorialDialog v-if="filtrosExportacion" :filtros="filtrosExportacion"
      @cerrar="filtrosExportacion = null" />
    <MantencionFotosDialog v-if="fotosSeleccion" :fila="fotosSeleccion" @cerrar="fotosSeleccion = null"
      @ver-detalle="abrirDetalleDesdeFotos" />
    <MantencionDetalle v-if="seleccion" :fila="seleccion" @cerrar="seleccion = null" />
  </section>
</template>
