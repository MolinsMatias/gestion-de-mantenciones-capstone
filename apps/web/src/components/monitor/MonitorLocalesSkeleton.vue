<template>
  <section aria-label="Cargando locales" aria-busy="true">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-lg font-bold text-slate-900">Locales</h2>
      <div aria-hidden="true" class="h-4 w-44 rounded bg-slate-200 motion-safe:animate-pulse" />
    </div>

    <div aria-hidden="true" class="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm motion-safe:animate-pulse">
      <div class="grid items-end gap-4 sm:grid-cols-[minmax(0,1fr)_12rem_auto]">
        <div>
          <div class="mb-2 h-4 w-24 rounded bg-slate-200" />
          <div class="h-[42px] w-full rounded-xl bg-slate-100" />
        </div>
        <div>
          <div class="mb-2 h-4 w-28 rounded bg-slate-200" />
          <div class="h-[42px] w-full rounded-xl bg-slate-100" />
        </div>
        <div class="h-[42px] w-full rounded-xl bg-slate-100 sm:w-28" />
      </div>
      <div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
        <div class="h-4 w-48 rounded bg-slate-100" />
      </div>
    </div>

    <p role="status" class="sr-only">Cargando locales…</p>

    <div aria-hidden="true" class="grid gap-4 motion-safe:animate-pulse md:grid-cols-2 xl:grid-cols-3">
      <div v-for="n in 6" :key="n" class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="flex items-start justify-between gap-3">
          <div class="size-11 shrink-0 rounded-xl bg-blue-50" />
          <div class="h-6 w-16 rounded-full bg-slate-100" />
        </div>
        <div class="mt-4 h-5 w-3/5 rounded bg-slate-200" />
        <div class="mt-2 h-4 w-4/5 rounded bg-slate-100" />
        <div class="mt-5 space-y-2.5 border-t border-slate-100 pt-4">
          <div class="h-4 w-2/5 rounded bg-slate-100" />
          <div class="h-4 w-2/5 rounded bg-slate-100" />
          <div class="h-4 w-4/5 rounded bg-slate-100" />
        </div>
        <div class="mt-4 h-4 w-28 rounded bg-blue-50" />
      </div>
    </div>
  </section>
</template>
