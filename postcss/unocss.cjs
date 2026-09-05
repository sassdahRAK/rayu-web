// Adapter: @unocss/postcss's CJS build exports { default: fn }, but Next.js
// calls require(plugin)(options) without unwrapping an ESM default export.
// This shim re-exports the default so the PostCSS plugin loader gets a callable.
module.exports = require('@unocss/postcss').default;
