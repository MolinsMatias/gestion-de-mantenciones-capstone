import {
  ClipboardCheck,
  ClipboardList,
  LifeBuoy,
  MapPin,
  QrCode,
  User,
  WifiOff,
  type LucideIcon,
} from 'lucide-react-native';
import React from 'react';
import { Text, View } from 'react-native';

interface GuideStep {
  step: number;
  title: string;
  description: string;
  icon: LucideIcon;
}

const HAPPY_PATH_STEPS: GuideStep[] = [
  {
    step: 1,
    title: 'Selecciona el local activo',
    description:
      'En la pestaña Inicio, elige o cambia el local donde realizarás la visita para cargar sus máquinas disponibles.',
    icon: MapPin,
  },
  {
    step: 2,
    title: 'Identifica la máquina',
    description:
      'Usa el botón central Escanear para leer el código QR de la máquina, o búscala manualmente desde la pestaña Máquinas.',
    icon: QrCode,
  },
  {
    step: 3,
    title: 'Completa la mantención',
    description:
      'Elige el tipo de intervención (preventiva, correctiva o inspección), responde los ítems de la pauta paso a paso, agrega observaciones si corresponde y define el estado final al guardar.',
    icon: ClipboardCheck,
  },
  {
    step: 4,
    title: 'Consulta el historial',
    description:
      'En la pestaña Historial, revisa las mantenciones registradas en el local activo, aplica filtros y abre cualquier registro para ver su detalle.',
    icon: ClipboardList,
  },
  {
    step: 5,
    title: 'Administra tu cuenta',
    description:
      'Desde Perfil > Información de la cuenta, actualiza tu nombre, apellidos y contraseña cuando lo necesites.',
    icon: User,
  },
];

export function HelpGuideContent() {
  return (
    <View className="gap-4">
      {/* Tarjeta introductoria */}
      <View className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <Text className="text-base font-bold text-slate-900">Guía rápida de uso</Text>
        <Text className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Sigue esta ruta recomendada durante tus visitas en terreno para registrar mantenciones de
          forma ordenada y mantener el historial al día.
        </Text>
      </View>

      {/* Tarjeta con la ruta típica paso a paso */}
      <View className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <Text className="text-base font-bold text-slate-900">Ruta paso a paso</Text>
        <Text className="mt-0.5 text-xs text-slate-500">
          Flujo principal desde la llegada al local hasta el cierre de la intervención.
        </Text>

        <View className="mt-4">
          {HAPPY_PATH_STEPS.map((item, index) => {
            const Icon = item.icon;
            const isLast = index === HAPPY_PATH_STEPS.length - 1;

            return (
              <View key={item.step} className="flex-row gap-3.5">
                {/* Indicador numérico + línea conectora */}
                <View className="items-center">
                  <View
                    accessible={false}
                    importantForAccessibility="no-hide-descendants"
                    className="h-9 w-9 items-center justify-center rounded-xl bg-blue-50 border border-blue-100"
                  >
                    <Icon size={18} color="#1769e6" strokeWidth={1.8} />
                  </View>
                  {!isLast ? <View className="my-1.5 w-px flex-1 bg-slate-200" /> : null}
                </View>

                {/* Contenido del paso */}
                <View className={`min-w-0 flex-1 ${isLast ? 'pb-0' : 'pb-5'}`}>
                  <View className="flex-row items-center gap-2">
                    <View className="rounded-md bg-slate-100 px-2 py-0.5">
                      <Text className="text-[11px] font-bold text-slate-700">Paso {item.step}</Text>
                    </View>
                  </View>
                  <Text className="mt-1.5 text-[15px] font-semibold leading-snug text-slate-900">
                    {item.title}
                  </Text>
                  <Text className="mt-1 text-xs leading-relaxed text-slate-600">
                    {item.description}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* Tarjeta informativa de modo local / sin conexión */}
      <View className="flex-row items-start gap-3.5 rounded-2xl border border-amber-200/80 bg-amber-50 p-4">
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          className="mt-0.5 h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100"
        >
          <WifiOff size={18} color="#b45309" strokeWidth={1.8} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="text-sm font-semibold text-amber-900">Modo local y sincronización</Text>
          <Text className="mt-1 text-xs leading-relaxed text-amber-800">
            Si pierdes conexión en terreno, tus borradores y mantenciones completadas se guardan de
            forma local y se sincronizan automáticamente al recuperar internet. Para editar tu
            información de cuenta o cambiar contraseña sí necesitas conexión.
          </Text>
        </View>
      </View>

      {/* Tarjeta de soporte */}
      <View className="flex-row items-start gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <View
          accessible={false}
          importantForAccessibility="no-hide-descendants"
          className="mt-0.5 h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100"
        >
          <LifeBuoy size={18} color="#334155" strokeWidth={1.8} />
        </View>
        <View className="min-w-0 flex-1">
          <Text className="text-sm font-semibold text-slate-900">¿Necesitas ayuda adicional?</Text>
          <Text className="mt-1 text-xs leading-relaxed text-slate-600">
            Para activación de cuentas, máquinas faltantes o problemas técnicos con la plataforma,
            comunícate con tu administrador de Bowling Services.
          </Text>
        </View>
      </View>
    </View>
  );
}
