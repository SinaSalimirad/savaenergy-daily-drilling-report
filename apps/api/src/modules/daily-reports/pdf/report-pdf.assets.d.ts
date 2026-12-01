// Bun's import attributes load these templates as raw strings and expose the bundled image path.
declare module "*/assets/inventory.html" {
  const html: string;
  export default html;
}

declare module "*/assets/report.html" {
  const html: string;
  export default html;
}

declare module "*/assets/report.css" {
  const css: string;
  export default css;
}

declare module "*/assets/sava-energy.png" {
  const path: string;
  export default path;
}
