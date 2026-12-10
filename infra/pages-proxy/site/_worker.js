// Reenvía todo r-cube-store.pages.dev al Worker r-cube (tienda y API) por service binding.
export default {
  fetch(request, env) {
    return env.R_CUBE.fetch(request);
  },
};
