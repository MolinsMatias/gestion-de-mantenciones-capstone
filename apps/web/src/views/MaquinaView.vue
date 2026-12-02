<script setup lang="ts">
import { onUnmounted, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import Dialog from 'primevue/dialog'
import { ArrowPathIcon, ExclamationTriangleIcon, PlusIcon } from '@heroicons/vue/24/outline'
import CambiarLocalModal from '../components/maquina/CambiarLocalModal.vue'
import { obtenerOpcionesCrearMaquina } from '../services/crear-maquina.service'
import CategoriasMaquinaModal from '../components/maquina/CategoriasMaquinaModal.vue'
import CargaSeccion from '../components/layout/CargaSeccion.vue'
import TablaPaginacion from '../components/ui/TablaPaginacion.vue'
import MaquinaFichaDatos from '../components/maquina/MaquinaFichaDatos.vue'
import type { MaquinaDetalle } from '../types/maquina'
import MaquinaAccionesBaja from '../components/maquina/MaquinaAccionesBaja.vue'
import { useCargaInicial } from '../composables/useCargaInicial'
import { useMaquinasStore } from '../stores/maquina'
import MaquinaFilter from '../components/maquina/MaquinaFilter.vue'
import MaquinaFila from '../components/maquina/MaquinaFila.vue'
import MaquinaDetallePanel from '../components/maquina/MaquinaDetallePanel.vue'
import CrearMaquinaModal from '../components/maquina/CrearMaquinaModal.vue'
import type { MaquinaCreada } from '../types/crear-maquina'

const catalogo = useMaquinasStore()
const mostrarCrearMaquina = ref(false)
const mostrarCategorias = ref(false)
const mensajeExito = ref('')

function abrirCrearMaquina(): void {
  mensajeExito.value = ''
  mostrarCrearMaquina.value = true
}

async function alCrearMaquina(maquina: MaquinaCreada): Promise<void> {
  mostrarCrearMaquina.value = false
  mensajeExito.value = `Máquina «${maquina.nombre}» agregada correctamente.`
  pausarWatchFiltros = true
  catalogo.limpiarFiltros()
  pausarWatchFiltros = false
  clearTimeout(esperaBusqueda)
  await catalogo.cargar(1, true)
  if (maquinasFiltradas.value.some(item => item.id === maquina.id)) {
    catalogo.seleccionar(maquina.id)
  }
}

const { busqueda, localId, categoriaId, estado, pagina, porPagina, paginas, orden, locales, categorias, total,
  maquinasFiltradas, maquinaSeleccionada, cargando, cargado, error } = storeToRefs(catalogo)

const mostrandoCargaInicial = useCargaInicial(async () => {
  catalogo.limpiar()
  await catalogo.cargar(1, true)
})

let esperaBusqueda: ReturnType<typeof setTimeout> | undefined
let pausarWatchFiltros = false

watch([busqueda, localId, categoriaId, estado, porPagina], ([nuevaBusqueda], [anteriorBusqueda]) => {
  clearTimeout(esperaBusqueda)
  if (!cargado.value || pausarWatchFiltros) return
  const cambioSoloBusqueda = nuevaBusqueda !== anteriorBusqueda && Boolean(nuevaBusqueda.trim())
  if (cambioSoloBusqueda) {
    esperaBusqueda = setTimeout(() => {
      void catalogo.cargar(1)
    }, 250)
  } else {
    void catalogo.cargar(1)
  }
})

watch(orden, () => {
  if (cargado.value) void catalogo.cargar(1)
}, { deep: true })

function alternarOrdenNombre(): void {
  orden.value = {
    campo: 'nombre',
    ascendente: orden.value.campo === 'nombre' ? !orden.value.ascendente : true,
  }
}

const mostrandoFicha = ref(false)
const maquinaBaja = ref<MaquinaDetalle | null>(null)
const procesandoBaja = ref(false)

const mostrandoCambioLocal = ref(false)
const cargandoDestinos = ref(false)
const destinosCambioLocal = ref<Awaited<ReturnType<typeof obtenerOpcionesCrearMaquina>>['locales']>([])
const mensajeFicha = ref('')
const errorFicha = ref('')
let solicitudDestinos: AbortController | undefined

async function abrirCambioLocal(): Promise<void> {
  if (!maquinaBaja.value || procesandoBaja.value || cargandoDestinos.value || mostrandoCambioLocal.value) return
  solicitudDestinos?.abort()
  const actual = new AbortController()
  solicitudDestinos = actual
  cargandoDestinos.value = true
  errorFicha.value = ''
  mensajeFicha.value = ''

  try {
    const opciones = await obtenerOpcionesCrearMaquina(actual.signal)
    if (actual.signal.aborted) return
    destinosCambioLocal.value = opciones.locales.filter(local => local.id !== maquinaBaja.value?.local_id)
    mostrandoCambioLocal.value = true
  } catch {
    if (!actual.signal.aborted) errorFicha.value = 'No se pudieron cargar los locales disponibles. Intenta nuevamente.'
  } finally {
    if (!actual.signal.aborted) cargandoDestinos.value = false
  }
}

function cerrarFicha(): void {
  solicitudDestinos?.abort()
  cargandoDestinos.value = false
  mostrandoCambioLocal.value = false
  maquinaBaja.value = null
  mostrandoFicha.value = false
}

async function alReasignarDesdeFicha(id: string, destinoId: string): Promise<void> {
  mostrandoCambioLocal.value = false
  const actual = maquinaBaja.value
  if (!actual || actual.id !== id) return

  const destino = destinosCambioLocal.value.find(local => local.id === destinoId)
  maquinaBaja.value = { ...actual, local_id: destinoId, localNombre: destino?.nombre ?? 'Local actualizado' }
  mensajeFicha.value = 'Local actualizado. El código y el historial de la máquina se conservan.'
  await catalogo.cargar()
  if (maquinaBaja.value?.id !== id) return
  if (localId.value === actual.local_id) localId.value = destinoId
  if (maquinasFiltradas.value.some(maquina => maquina.id === id)) catalogo.seleccionar(id)
}

function abrirBaja(): void {
  if (!maquinaSeleccionada.value || cargando.value || mostrandoFicha.value) return
  maquinaBaja.value = { ...maquinaSeleccionada.value }
  mensajeFicha.value = ''
  errorFicha.value = ''
  mensajeExito.value = ''
  mostrandoFicha.value = true
}

function cerrarBaja(): void {
  if (!procesandoBaja.value && !mostrandoCambioLocal.value) {
    mostrandoFicha.value = false
    cerrarFicha()
  }
}

async function alCompletarBaja(accion: 'desactivar' | 'reactivar' | 'retirar', id: string): Promise<void> {
  mostrandoFicha.value = false
  cerrarFicha()
  mensajeExito.value = {
    desactivar: 'Máquina desactivada. Puedes encontrarla en Todos o Inactivas.',
    reactivar: 'Máquina reactivada.',
    retirar: 'Máquina retirada del inventario. Su historial se conservó.',
  }[accion]
  await catalogo.cargar()
  if (accion !== 'retirar' && maquinasFiltradas.value.some(maquina => maquina.id === id)) {
    catalogo.seleccionar(id)
  }
}
onUnmounted(() => { clearTimeout(esperaBusqueda); solicitudDestinos?.abort(); catalogo.limpiar() })
</script>

<template>
  <header class="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
    <div>
      <p class="text-xs font-bold uppercase tracking-widest text-blue-600">Catálogo</p>
      <h1 class="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">Máquinas y códigos QR</h1>
      <p class="mt-2 text-sm text-slate-500">Consulta tus equipos y descarga su identificador.</p>
    </div>
    <div class="flex flex-wrap gap-3">
      <button type="button" :disabled="cargando || mostrandoCargaInicial" @click="catalogo.cargar(pagina, true)"
        class="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-50">
        <ArrowPathIcon class="size-5" :class="{ 'animate-spin': cargando }" aria-hidden="true" />{{ cargando ?
          'Actualizando…' : 'Actualizar' }}
      </button>
      <button type="button" :disabled="cargando || mostrandoCargaInicial"
        class="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        @click="mostrarCategorias = true">Gestionar categorías</button>
      <button type="button" :disabled="cargando || mostrandoCargaInicial" @click="abrirCrearMaquina"
        class="flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-50">
        <PlusIcon class="size-5" aria-hidden="true" />Agregar máquina
      </button>
    </div>
  </header>
  <p v-if="mensajeExito" role="status"
    class="mb-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{{ mensajeExito }}</p>
  <div v-if="error && !mostrandoCargaInicial" role="alert"
    class="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
    <ExclamationTriangleIcon class="size-5 shrink-0" aria-hidden="true" />{{ error }}
  </div>
  <MaquinaFilter v-model:busqueda="busqueda" v-model:local-id="localId" v-model:categoria-id="categoriaId"
    v-model:estado="estado" :locales="locales" :categorias="categorias"
    :deshabilitado="mostrandoCargaInicial || (cargando && !cargado)" @limpiar="catalogo.limpiarFiltros()" />
  <CargaSeccion v-if="mostrandoCargaInicial" variante="tabla" mensaje="Cargando máquinas…" />
  <template v-else-if="cargado">
    <p class="mb-4 text-sm text-slate-500" role="status">
      {{ cargando ? 'Actualizando máquinas…' : `${total} máquinas en total` }}
    </p>
    <div class="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div class="min-w-0">
        <section aria-label="Listado de máquinas" :aria-busy="cargando"
          class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-opacity duration-150"
          :class="{ 'opacity-60 pointer-events-none': cargando }">
          <div v-if="maquinasFiltradas.length" class="overflow-x-auto">
            <table class="w-full min-w-[650px] text-left">
              <thead class="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" class="px-5 py-4">
                    <button type="button" class="inline-flex items-center gap-1 font-bold uppercase hover:text-slate-800"
                      @click="alternarOrdenNombre">
                      Equipo
                      <span aria-hidden="true">{{ orden.ascendente ? '↑' : '↓' }}</span>
                    </button>
                  </th>
                  <th scope="col" class="px-4 py-4">Categoría</th>
                  <th scope="col" class="px-4 py-4">Local</th>
                  <th scope="col" class="px-4 py-4">Registro</th>
                </tr>
              </thead>
              <tbody>
                <MaquinaFila v-for="maquina in maquinasFiltradas" :key="maquina.id" :maquina="maquina"
                  :seleccionada="maquinaSeleccionada?.id === maquina.id" @seleccionar="catalogo.seleccionar" />
              </tbody>
            </table>
          </div>
          <p v-else class="p-10 text-center text-sm text-slate-500">{{ total === 0 && !busqueda && !localId && !categoriaId && estado === 'todos' ? `No hay máquinas disponibles para tu
            usuario.` : 'No hay máquinas que coincidan con los filtros.' }}</p>
        </section>
        <TablaPaginacion :pagina="pagina" :paginas="paginas" :total="total" :por-pagina="porPagina"
          :cargando="cargando" etiqueta="máquinas" @cambiar-pagina="catalogo.cargar($event)"
          @cambiar-por-pagina="porPagina = $event" />
      </div>
      <div v-if="maquinaSeleccionada" class="space-y-3 xl:sticky xl:top-8">
        <button type="button" :disabled="cargando"
          class="flex h-[42px] w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          @click="abrirBaja">Ver ficha y gestionar estado</button>
        <MaquinaDetallePanel :maquina="maquinaSeleccionada" />
      </div>
    </div>
    <p class="mt-6 text-xs leading-relaxed text-slate-500">Activo e inactivo corresponden al registro del catálogo. El
      estado operativo se obtiene de las mantenciones.</p>
  </template>
  <Dialog v-model:visible="mostrandoFicha" modal block-scroll :draggable="false"
    header="Ficha de la máquina" :closable="!procesandoBaja" :close-on-escape="!procesandoBaja"
    :dismissable-mask="!procesandoBaja"
    :style="{ width: 'min(44rem, calc(100vw - 2rem))', maxHeight: '90dvh' }"
    @hide="cerrarFicha">
    <div tabindex="-1" autofocus class="space-y-5 py-2 outline-none">
      <MaquinaFichaDatos v-if="maquinaBaja" :maquina="maquinaBaja" />
      <p v-if="mensajeFicha" role="status" class="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">{{
        mensajeFicha
      }}</p>
      <p v-if="errorFicha" role="alert" class="rounded-lg bg-red-50 p-3 text-sm text-red-700">{{ errorFicha }}</p>
      <button v-if="maquinaBaja" type="button" :disabled="procesandoBaja || cargandoDestinos || cargando"
        class="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50"
        @click="abrirCambioLocal">{{ cargandoDestinos ? 'Cargando locales…' : 'Cambiar local' }}</button>
      <fieldset :disabled="cargandoDestinos || cargando" class="min-w-0 border-0 p-0">
        <MaquinaAccionesBaja v-if="maquinaBaja" :key="maquinaBaja.id" :id="maquinaBaja.id"
          :nombre="maquinaBaja.nombre" :activo="maquinaBaja.activo" @completado="alCompletarBaja"
          @ocupado="procesandoBaja = $event" />
      </fieldset>
    </div>

    <template #footer>
      <button type="button" :disabled="procesandoBaja"
        class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        @click="cerrarBaja">
        Cerrar
      </button>
    </template>
  </Dialog>
  <CambiarLocalModal v-if="mostrandoCambioLocal && maquinaBaja" :key="maquinaBaja.id" :maquina="maquinaBaja"
    :locales="destinosCambioLocal" @cancelar="mostrandoCambioLocal = false" @reasignada="alReasignarDesdeFicha" />
  <CategoriasMaquinaModal v-if="mostrarCategorias" @cerrar="mostrarCategorias = false"
    @actualizado="catalogo.cargar(pagina, true)" />
  <CrearMaquinaModal v-if="mostrarCrearMaquina" @cerrar="mostrarCrearMaquina = false" @creada="alCrearMaquina" />
</template>
