/**
 * Stylesheets are imported for their effect, not their value.
 */
declare module "*.css";

/**
 * An asset imported with `?url` is the address the build serves it at.
 */
declare module "*?url" {
  const url: string;
  export default url;
}

/**
 * A worker imported with `?worker&url` is built on its own, and this is the
 * address the build serves it at.
 */
declare module "*?worker&url" {
  const url: string;
  export default url;
}
