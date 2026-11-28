<template>
  <section class="page-container items-center text-center py-16">
    <span class="material-symbols-outlined text-5xl text-base-content/40">search_off</span>
    <h1 class="text-2xl font-bold">Page not found</h1>
    <p class="text-base-content/70 max-w-md">
      The listing or page you are looking for may have been removed or moved.
    </p>
    <div class="flex gap-2">
      <RouterLink to="/" class="btn btn-primary btn-sm">Go Home</RouterLink>
      <RouterLink to="/services" class="btn btn-outline btn-sm">Browse Listings</RouterLink>
    </div>
  </section>
</template>