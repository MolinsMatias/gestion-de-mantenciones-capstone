import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  obtenerCatalogosFiltrosMaquina,
  obtenerMaquinasPaginadas,
  type CatalogosMaquina,
} from '../services/maquina.service'
import type { CatalogoOpcion, MaquinaDetalle } from '../types/maquina'

export const POR_PAGINA_MAQUINAS = 10

export const useMaquinasStore = defineStore('maquinas', () => {
  const maquinas = ref<MaquinaDetalle[]>([])
  const locales = ref<CatalogoOpcion[]>([])
  const categorias = ref<CatalogoOpcion[]>([])
  const marcas = ref<CatalogoOpcion[]>([])
  const busqueda = ref('')
  const localId = ref('')
  const categoriaId = ref('')
  const estado = ref<'todos' | 'activas' | 'inactivas'>('todos')
  const pagina = ref(1)
  const porPagina = ref(POR_PAGINA_MAQUINAS)
  const total = ref(0)
  const orden = ref<{ campo: 'nombre' | 'codigo_interno' | 'activo'; ascendente: boolean }>({
    campo: 'nombre',
    ascendente: true,
  })
  const seleccionId = ref<string | null>(null)
  const cargando = ref(false)
  const cargado = ref(false)
  const error = ref('')
  let version = 0
  let controller: AbortController | null = null
  let catalogosCargados = false

  const paginas = computed(() => Math.max(1, Math.ceil(total.value / porPagina.value)))
  const maquinasFiltradas = computed(() => maquinas.value)

  const maquinaSeleccionada = computed(() =>
    maquinas.value.find(maquina => maquina.id === seleccionId.value) ??
    maquinas.value[0] ?? null,
  )

  function seleccionar(id: string): void {
    seleccionId.value = id
  }

  function limpiarFiltros(): void {
    busqueda.value = ''
    localId.value = ''
    categoriaId.value = ''
    estado.value = 'todos'
    pagina.value = 1
  }

  async function cargar(destino = pagina.value, recargarCatalogos = false): Promise<void> {
    controller?.abort()
    const solicitud = ++version
    const actual = new AbortController()
    controller = actual
    cargando.value = true
    error.value = ''

    try {
      let catalogos: CatalogosMaquina
      if (recargarCatalogos || !catalogosCargados) {
        catalogos = await obtenerCatalogosFiltrosMaquina(actual.signal)
        if (solicitud !== version) return
        locales.value = catalogos.locales
        categorias.value = catalogos.categorias
        marcas.value = catalogos.marcas
        catalogosCargados = true
      } else {
        catalogos = {
          locales: locales.value,
          categorias: categorias.value,
          marcas: marcas.value,
        }
      }

      let paginaDestino = Math.max(1, destino)
      let resultado = await obtenerMaquinasPaginadas(
        {
          pagina: paginaDestino,
          porPagina: porPagina.value,
          busqueda: busqueda.value,
          localId: localId.value,
          categoriaId: categoriaId.value,
          estado: estado.value,
          orden: orden.value,
        },
        catalogos,
        actual.signal,
      )
      if (solicitud !== version) return

      const ultima = Math.max(1, Math.ceil(resultado.total / porPagina.value))
      if (paginaDestino > ultima) {
        paginaDestino = ultima
        resultado = await obtenerMaquinasPaginadas(
          {
            pagina: paginaDestino,
            porPagina: porPagina.value,
            busqueda: busqueda.value,
            localId: localId.value,
            categoriaId: categoriaId.value,
            estado: estado.value,
            orden: orden.value,
          },
          catalogos,
          actual.signal,
        )
        if (solicitud !== version) return
      }

      maquinas.value = resultado.maquinas
      total.value = resultado.total
      pagina.value = paginaDestino
      cargado.value = true

      if (!resultado.maquinas.some(m => m.id === seleccionId.value)) {
        seleccionId.value = resultado.maquinas[0]?.id ?? null
      }
    } catch (causa: unknown) {
      actual.abort()
      if (solicitud !== version) return
      if (import.meta.env.DEV && causa instanceof Error) {
        console.error('[Máquinas] No se pudo cargar el catálogo:', causa.message)
      }
      error.value = 'No se pudo actualizar el catálogo. Revisa tu conexión y permisos e intenta nuevamente.'
    } finally {
      if (solicitud === version) {
        cargando.value = false
        controller = null
      }
    }
  }

  function limpiar(): void {
    version++
    controller?.abort()
    controller = null
    maquinas.value = []
    locales.value = []
    categorias.value = []
    marcas.value = []
    catalogosCargados = false
    total.value = 0
    pagina.value = 1
    seleccionId.value = null
    cargando.value = false
    cargado.value = false
    error.value = ''
    limpiarFiltros()
  }

  return {
    busqueda, localId, categoriaId, estado, pagina, porPagina, paginas, orden,
    locales, categorias, total, maquinasFiltradas, maquinaSeleccionada,
    cargando, cargado, error, seleccionar, limpiarFiltros, cargar, limpiar,
  }
})
