<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue'
import CargaSeccion from '../components/layout/CargaSeccion.vue'
import { useCargaInicial } from '../composables/useCargaInicial'
import DataTable from 'primevue/datatable'
import Column from 'primevue/column'
import Dialog from 'primevue/dialog'
import Select from 'primevue/select'
import PautaDetalle from '../components/pauta/PautaDetalle.vue'
import PautaGestionModal from '../components/pauta/PautaGestionModal.vue'
import TablaPaginacion from '../components/ui/TablaPaginacion.vue'
import { obtenerCatalogoPautas, type Pauta, type CategoriaPauta, type AccionPauta, type AccionVersionPauta } from '../services/pauta.service'

const pautas = ref<Pauta[]>([])
const categorias = ref<CategoriaPauta[]>([])
const cargando = ref(false)
const error = ref(false)
const busqueda = ref('')
const categoriaId = ref('')
const estado = ref('')
const pagina = ref(1)
const porPagina = ref(10)
const seleccionadaId = ref<string | null>(null)
const gestion = ref<{ accion: AccionPauta | AccionVersionPauta; pauta?: Pauta } | null>(null)
const mensaje = ref('')
let solicitud: AbortController | null = null

const opcionesCategorias = computed(() => [
  { id: '', nombre: 'Todas' },
  ...categorias.value,
])

const opcionesEstado = [
  { label: 'Sin archivar', value: '' },
  { label: 'Activas', value: 'activa' },
  { label: 'Inactivas', value: 'inactiva' },
  { label: 'Borradores', value: 'borrador' },
  { label: 'Archivadas', value: 'archivada' },
]

function abrirGestion(accion: AccionPauta | AccionVersionPauta, pauta?: Pauta): void {
  if (cargando.value || gestion.value || (accion !== 'crear' && !pauta)) return
  mensaje.value = ''
  gestion.value = { accion, pauta }
}

async function alCompletar(accion: AccionPauta | AccionVersionPauta, id: string): Promise<void> {
  seleccionadaId.value = null
  gestion.value = null
  mensaje.value = {
    crear: 'Pauta creada.', editar: 'Pauta actualizada.', eliminar: 'Pauta archivada.',
    crear_borrador: 'Borrador disponible para editar.', publicar: 'Versión publicada; la anterior quedó archivada.',
  }[accion]
  if (accion === 'publicar') estado.value = 'activa'
  await cargar()
  if (accion === 'crear_borrador') {
    const borrador = pautas.value.find(p => p.id === id)
    if (borrador) {
      estado.value = 'borrador'
      seleccionadaId.value = id
      gestion.value = { accion: 'editar', pauta: borrador }
    }
  }
}

function estadoPauta(p: Pauta) {
  return p.eliminado_at ? 'archivada' : p.borrador_version ? 'borrador' : p.activo ? 'activa' : 'inactiva'
}
const etiquetas = { archivada: 'Archivada', borrador: 'Borrador', activa: 'Activa', inactiva: 'Inactiva' }

const categoriasPorId = computed(() => new Map(categorias.value.map(c => [c.id, c.nombre])))
function nombreCategoria(id: string) { return categoriasPorId.value.get(id) ?? 'Categoría no disponible' }
function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}
const filtradas = computed(() => {
  const texto = normalizar(busqueda.value)
  return pautas.value.filter(p =>
    normalizar(p.nombre).includes(texto) &&
    (!categoriaId.value || p.categoria_id === categoriaId.value) &&
    (estado.value ? estadoPauta(p) === estado.value : !p.eliminado_at),
  )
})
const total = computed(() => filtradas.value.length)
const paginas = computed(() => Math.max(1, Math.ceil(total.value / porPagina.value)))
const pautasPagina = computed(() => {
  const inicio = (pagina.value - 1) * porPagina.value
  return filtradas.value.slice(inicio, inicio + porPagina.value)
})
const seleccionada = computed(() => pautas.value.find(p => p.id === seleccionadaId.value))
const detalleVisible = computed({
  get: () => seleccionada.value !== undefined,
  set: (visible: boolean) => {
    if (!visible) seleccionadaId.value = null
  },
})
watch([busqueda, categoriaId, estado, porPagina], () => { pagina.value = 1 })

async function cargar() {
  if (cargando.value) return
  const actual = new AbortController()
  solicitud = actual
  cargando.value = true
  error.value = false
  try {
    const resultado = await obtenerCatalogoPautas(actual.signal)
    if (actual.signal.aborted) return
    pautas.value = resultado.pautas
    categorias.value = resultado.categorias
    pagina.value = 1
    if (!seleccionada.value) seleccionadaId.value = null
  } catch {
    if (!actual.signal.aborted) error.value = true
  } finally {
    if (!actual.signal.aborted) cargando.value = false
  }
}

function verPauta(id: string) {
  seleccionadaId.value = id
}
const mostrandoCargaInicial = useCargaInicial(cargar)
onUnmounted(() => solicitud?.abort())
</script>

<template>
  <section aria-labelledby="titulo-pautas">
    <header class="mb-5 flex items-start justify-between gap-4">
      <div>
        <h1 id="titulo-pautas" class="text-2xl font-bold">Pautas de mantenimiento</h1>
        <p class="mt-1 text-sm text-slate-600">Consulta las instrucciones por categoría de máquina.</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" :disabled="cargando"
          class="inline-flex h-[42px] items-center justify-center rounded-lg bg-blue-700 px-3 text-sm font-semibold text-white disabled:opacity-50"
          @click="abrirGestion('crear')">
          Crear pauta
        </button>
        <button type="button" :disabled="cargando"
          class="inline-flex h-[42px] items-center justify-center rounded-lg border border-slate-300 px-3 text-sm disabled:opacity-50"
          @click="cargar">
          Actualizar
        </button>
      </div>
    </header>

    <div class="mb-4 grid gap-3 sm:grid-cols-3">
      <label class="text-sm">Buscar por nombre
        <input v-model="busqueda" type="search"
          class="mt-1 h-[42px] w-full rounded-lg border border-slate-300 bg-white px-3 text-sm" />
      </label>
      <label for="filtro-categoria-pauta" class="text-sm">Categoría
        <Select id="filtro-categoria-pauta" input-id="filtro-categoria-pauta" v-model="categoriaId"
          :options="opcionesCategorias" option-label="nombre" option-value="id" placeholder="Todas las categorías"
          filter filter-placeholder="Buscar categoría…" empty-message="No hay categorías disponibles"
          empty-filter-message="No se encontraron coincidencias" class="mt-1 w-full" />
      </label>
      <label for="filtro-estado-pauta" class="text-sm">Estado
        <Select id="filtro-estado-pauta" input-id="filtro-estado-pauta" v-model="estado" :options="opcionesEstado"
          option-label="label" option-value="value" placeholder="Sin archivar" class="mt-1 w-full" />
      </label>
    </div>

    <p v-if="mensaje" role="status" class="mb-3 text-sm text-emerald-700">{{ mensaje }}</p>
    <p v-if="error && !mostrandoCargaInicial" role="alert" class="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
      No se pudo cargar el catálogo. Comprueba los permisos de lectura o pulsa Actualizar.
    </p>

    <CargaSeccion v-if="mostrandoCargaInicial" variante="tabla" mensaje="Cargando pautas…" />
    <template v-else>
      <div class="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
        <DataTable :value="pautasPagina" data-key="id" :table-style="{ minWidth: '38rem' }">
          <template #empty>{{ error ? 'Catálogo no disponible.' : 'No hay pautas que coincidan.' }}</template>
          <Column field="nombre" header="Pauta" />
          <Column header="Categoría">
            <template #body="{ data }">{{ nombreCategoria(data.categoria_id) }}</template>
          </Column>
          <Column field="version" header="Versión" />
          <Column header="Estado">
            <template #body="{ data }">
              <span class="rounded-full px-2 py-1 text-xs font-medium"
                :class="data.activo ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700'">
                {{ etiquetas[estadoPauta(data)] }}
              </span>
            </template>
          </Column>
          <Column header="Acción">
            <template #body="{ data }">
              <button type="button" class="font-semibold text-blue-700 hover:underline" @click="verPauta(data.id)">
                Ver pauta
              </button>
            </template>
          </Column>
        </DataTable>
      </div>
      <TablaPaginacion :pagina="pagina" :paginas="paginas" :total="total" :por-pagina="porPagina"
        :cargando="cargando" etiqueta="pautas" @cambiar-pagina="pagina = $event"
        @cambiar-por-pagina="porPagina = $event" />
    </template>

    <Dialog v-if="!gestion" v-model:visible="detalleVisible" modal block-scroll header="Detalle de pauta"
      :style="{ width: 'min(72rem, calc(100vw - 2rem))', maxHeight: '90dvh' }">
      <div tabindex="-1" autofocus class="outline-none">
        <PautaDetalle v-if="seleccionada" :key="seleccionada.id" :pauta="seleccionada"
          :categoria="nombreCategoria(seleccionada.categoria_id)" />
      </div>
      <template #footer>
        <div v-if="seleccionada && !seleccionada.eliminado_at" class="flex flex-wrap justify-end gap-2">
          <button v-if="seleccionada.activo" type="button" :disabled="cargando"
            class="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
            @click="abrirGestion('crear_borrador', seleccionada)">Crear nueva versión</button>
          <button v-if="seleccionada.borrador_version" type="button" :disabled="cargando"
            class="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white"
            @click="abrirGestion('publicar', seleccionada)">Publicar versión</button>
          <button type="button" :disabled="cargando"
            class="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"
            @click="abrirGestion('editar', seleccionada)">
            Editar pauta
          </button>
          <button type="button" :disabled="cargando"
            class="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50"
            @click="abrirGestion('eliminar', seleccionada)">
            Archivar pauta
          </button>
        </div>
      </template>
    </Dialog>
    <PautaGestionModal v-if="gestion" :accion="gestion.accion" :pauta="gestion.pauta" :categorias="categorias"
      @cerrar="gestion = null" @completado="alCompletar" />
  </section>
</template>
